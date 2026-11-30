"use server";

import { revalidatePath } from "next/cache";

import { ledgerSettingsHref, routePaths } from "config/paths";
import { createRequestContainer } from "internal/container";
import { parseExecuteDataImportBatchForm } from "internal/dataImport/adapter/next/formParser";
import {
  dataImportErrorCodes,
  dataImportErrorMessages,
} from "internal/dataImport/errors";
import { getImportIncomeLinkFeatureIssue } from "internal/dataImport/util/importIncomeLinks";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createErrorState } from "internal/shared/adapter/next/actionState";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { AppError } from "internal/shared/errors/appError";
import type { DataImportBatchActionState } from "types/dataImport";

/**
 * 「开始导入」的单批 Server Action。文件由浏览器端解析，这里每次只接收这一批
 * 的行数据（JSON），重新校验其结构，并重新确认当前用户与当前账本后执行。
 */
export async function executeDataImportBatch(
  _previousState: DataImportBatchActionState,
  formData: FormData,
): Promise<DataImportBatchActionState> {
  const { currentLedger, userId } = await requireCurrentUserAndLedger();
  const parsed = parseExecuteDataImportBatchForm(formData);
  if (!parsed.ok) {
    return createErrorState(dataImportErrorMessages[parsed.error]);
  }

  const featureIssue = getImportIncomeLinkFeatureIssue(
    parsed.value.units,
    currentLedger.transactionItemSpecialStatusEnabled === true,
  );
  if (featureIssue) return createErrorState(featureIssue);

  let dependencies:
    | Awaited<ReturnType<typeof createServerRequestDependencies>>
    | undefined;

  try {
    dependencies = await createServerRequestDependencies();
    const container = createRequestContainer(dependencies);
    const service = container.dataImport.createExecutionService(currentLedger);
    const { resolvedHolderMapping, ...batch } = await service.executeBatch({
      holderMapping: parsed.value.holderMapping,
      ledgerId: currentLedger.id,
      timeZoneOffsetMinutes: parsed.value.timeZoneOffsetMinutes,
      units: parsed.value.units,
      ...(parsed.value.previousExpenseItemIds
        ? { previousExpenseItemIds: parsed.value.previousExpenseItemIds }
        : {}),
      userId,
    });
    if (batch.createdPlaceholderCount > 0) {
      // 新建的待邀请成员要出现在成员管理、账户持有人候选与下一次导入的候选里。
      [
        ledgerSettingsHref(currentLedger.id),
        routePaths.accounts,
        routePaths.settingsDataImport,
      ].forEach((path) => revalidatePath(path));
    }
    return { batch, resolvedHolderMapping };
  } catch (error) {
    if (error instanceof AppError) {
      return createErrorState(error.message);
    }

    const logContext = {
      errorName: error instanceof Error ? error.name : "unknown",
      ledgerId: currentLedger.id,
    };
    if (dependencies) {
      dependencies.logger.error(
        "[dataImport] execute batch action failed unexpectedly",
        logContext,
      );
    } else {
      console.error(
        "[dataImport] execute batch action failed unexpectedly",
        logContext,
      );
    }
    return createErrorState(
      dataImportErrorMessages[dataImportErrorCodes.executionFailed],
    );
  }
}
