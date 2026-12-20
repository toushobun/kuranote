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
import type {
  DataImportBatchActionState,
  PrepareImportMerchantMergesAction,
} from "types/dataImport";
import { z } from "zod";

import { merchantNameMaxLength } from "config/merchantLimits";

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

const merchantMergeNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(merchantNameMaxLength);
const merchantMergesSchema = z
  .array(
    z.object({
      aliases: z.array(merchantMergeNameSchema).min(1).max(100),
      name: merchantMergeNameSchema,
    }),
  )
  .max(1000);

/**
 * 随手记导入开始前：把用户勾选合并的写法相近商家准备好（#1238）。
 * 之后导入的记录用合并后的名称，自然落到这个商家。
 */
export const prepareImportMerchantMerges: PrepareImportMerchantMergesAction =
  async function prepareImportMerchantMerges(merges) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const parsed = merchantMergesSchema.safeParse(merges);
    if (!parsed.success) {
      return createErrorState(
        dataImportErrorMessages[dataImportErrorCodes.validationFailed],
      );
    }
    try {
      const dependencies = await createServerRequestDependencies();
      await createRequestContainer(dependencies)
        .dataImport.createExecutionService(currentLedger)
        .prepareMerchantMerges({
          ledgerId: currentLedger.id,
          merges: parsed.data,
        });
      return {};
    } catch (error) {
      if (error instanceof AppError) return createErrorState(error.message);
      console.error(
        "[dataImport] prepare merchant merges failed unexpectedly",
        {
          errorName: error instanceof Error ? error.name : "unknown",
          ledgerId: currentLedger.id,
        },
      );
      return createErrorState(
        dataImportErrorMessages[dataImportErrorCodes.executionFailed],
      );
    }
  };
