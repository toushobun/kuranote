import "server-only";

import { transactionAttachmentMessages } from "config/transactionAttachmentMessages";
import type { RequestContainer } from "internal/container";
import type { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createErrorState } from "internal/shared/adapter/next/actionState";
import { AppError } from "internal/shared/errors/appError";
import { isRetryableError } from "internal/shared/errors/retryableError";
import {
  parseLinkedEditActionInput,
  validateLinkedEditTransactionForm,
} from "internal/transaction/adapter/next/linkedEditInput";
import {
  balanceAdjustmentErrorMessages,
  toTransactionActionErrorCode,
  transactionActionErrorMessages,
  transactionLinkedEditErrorMessages,
  transactionValidationErrorMessages,
  updateTransactionValidationErrorMessages,
  voidTransactionValidationErrorMessages,
} from "internal/transaction/errors";
import {
  parseTransactionAttachmentIds,
  parseUpdateBalanceAdjustmentForm,
  validateTransactionForm,
  validateUpdateTransferTransactionForm,
  validateVoidTransactionForm,
} from "internal/transaction/schema";
import type { TransactionActionState } from "types/transactions";

/** 一次记账写入需要的当前账本与请求级交易服务；表单校验通过后才读取。 */
export type TransactionWriteContext = {
  currentLedger: Awaited<
    ReturnType<typeof requireCurrentUserAndLedger>
  >["currentLedger"];
  transaction: RequestContainer["transaction"];
};

/**
 * 记账写入的结果：成功时带上保存后的记账时间（用于跳回对应月份）；
 * 失败时带上可直接展示的失败态，retryable 表示网络、数据库等临时问题。
 */
export type LoadTransactionWriteContext =
  () => Promise<TransactionWriteContext>;

export type TransactionWriteOutcome<TransactionAt = string> =
  | {
      ok: true;
      transactionAt: TransactionAt;
      transactionRecordId: string | null;
    }
  | { ok: false; retryable: boolean; state: TransactionActionState };

type TransactionWriteFailure = Extract<TransactionWriteOutcome, { ok: false }>;

function rejected(error: string): TransactionWriteFailure {
  return { ok: false, retryable: false, state: createErrorState(error) };
}

function failed(error: unknown, fallback: string): TransactionWriteFailure {
  const retryable = isRetryableError(error);
  if (error instanceof AppError) {
    const errorCode = toTransactionActionErrorCode(error.code);
    return {
      ok: false,
      retryable,
      state: errorCode
        ? { ...createErrorState(error.message), errorCode }
        : createErrorState(error.message),
    };
  }
  console.error("[transaction] transaction action failed unexpectedly", {
    errorName: error instanceof Error ? error.name : "unknown",
  });
  return { ok: false, retryable, state: createErrorState(fallback) };
}

export async function performCreateTransaction(
  formData: FormData,
  loadContext: LoadTransactionWriteContext,
): Promise<TransactionWriteOutcome> {
  const validation = validateTransactionForm(formData);
  if (!validation.ok) {
    return rejected(transactionValidationErrorMessages[validation.error]);
  }

  const values = validation.value;
  const attachments = parseTransactionAttachmentIds(formData);
  if (!attachments.ok) return rejected(transactionAttachmentMessages.invalid);
  const { currentLedger, transaction } = await loadContext();
  let transactionRecordId: string | void;
  try {
    if (values.type === "transfer") {
      transactionRecordId = await transaction.service.createTransfer({
        accountId: values.accountId,
        ledgerId: currentLedger.id,
        note: values.note,
        transactionAt: values.transactionAt,
        transferAmount: values.transferAmount,
        transferTargetAmount: values.transferTargetAmount,
        transferFeeAmount: values.transferFeeAmount,
        transferTargetAccountId: values.transferTargetAccountId,
      });
    } else {
      transactionRecordId = await transaction.service.createNormal({
        ledgerId: currentLedger.id,
        ...values,
        attachmentIds: attachments.value ?? [],
      });
    }
  } catch (error) {
    return failed(error, transactionActionErrorMessages.createFailed);
  }
  return {
    ok: true,
    transactionAt: values.transactionAt,
    transactionRecordId: transactionRecordId ?? null,
  };
}

async function performUpdateTransaction(
  formData: FormData,
  loadContext: LoadTransactionWriteContext,
): Promise<TransactionWriteOutcome> {
  const validation = validateLinkedEditTransactionForm(formData);
  if (!validation.ok) {
    return rejected(updateTransactionValidationErrorMessages[validation.error]);
  }
  const attachments = parseTransactionAttachmentIds(formData);
  if (!attachments.ok) return rejected(transactionAttachmentMessages.invalid);
  const linkedEditInput = parseLinkedEditActionInput(
    formData,
    validation.value.items.map((item) => item.id),
  );
  if (!linkedEditInput) {
    return rejected(transactionLinkedEditErrorMessages.inputInvalid);
  }
  const { currentLedger, transaction } = await loadContext();
  try {
    await transaction.linkedTransactionEditService.updateNormal(currentLedger, {
      ledgerId: currentLedger.id,
      ...validation.value,
      ...linkedEditInput,
      attachmentIds: attachments.value,
    });
  } catch (error) {
    return failed(error, transactionActionErrorMessages.updateFailed);
  }
  return {
    ok: true,
    transactionAt: validation.value.transactionAt,
    transactionRecordId: validation.value.transactionRecordId,
  };
}

async function performUpdateTransferTransaction(
  formData: FormData,
  loadContext: LoadTransactionWriteContext,
): Promise<TransactionWriteOutcome> {
  const validation = validateUpdateTransferTransactionForm(formData);
  if (!validation.ok) {
    return rejected(updateTransactionValidationErrorMessages[validation.error]);
  }
  const values = validation.value;
  const { currentLedger, transaction } = await loadContext();
  try {
    await transaction.service.updateTransfer({
      accountId: values.accountId,
      ledgerId: currentLedger.id,
      note: values.note,
      transactionAt: values.transactionAt,
      transactionRecordId: values.transactionRecordId,
      transferAmount: values.transferAmount,
      transferTargetAmount: values.transferTargetAmount,
      transferFeeAmount: values.transferFeeAmount,
      transferTargetAccountId: values.transferTargetAccountId,
    });
  } catch (error) {
    return failed(error, transactionActionErrorMessages.transferUpdateFailed);
  }
  return {
    ok: true,
    transactionAt: values.transactionAt,
    transactionRecordId: values.transactionRecordId,
  };
}

/** 编辑页保存：按原类型与目标类型分到普通记录或转账的更新。 */
export async function performSaveEditTransaction(
  formData: FormData,
  loadContext: LoadTransactionWriteContext,
): Promise<TransactionWriteOutcome> {
  const sourceType = String(formData.get("sourceType") ?? "").trim();
  const targetType = String(
    formData.get("targetType") ?? formData.get("type") ?? "",
  ).trim();
  const validTypes = new Set(["expense", "income", "transfer"]);
  if (!validTypes.has(sourceType) || !validTypes.has(targetType)) {
    return rejected(transactionActionErrorMessages.typeInvalid);
  }
  if (
    sourceType === targetType ||
    (sourceType !== "transfer" && targetType !== "transfer")
  ) {
    return targetType === "transfer"
      ? performUpdateTransferTransaction(formData, loadContext)
      : performUpdateTransaction(formData, loadContext);
  }
  return rejected(transactionActionErrorMessages.typeInvalid);
}

export async function performVoidTransaction(
  formData: FormData,
  loadContext: LoadTransactionWriteContext,
): Promise<TransactionWriteOutcome<null>> {
  const validation = validateVoidTransactionForm(formData);
  if (!validation.ok) {
    return rejected(voidTransactionValidationErrorMessages[validation.error]);
  }
  const { currentLedger, transaction } = await loadContext();
  try {
    await transaction.linkedTransactionEditService.void(currentLedger, {
      ledgerId: currentLedger.id,
      ...validation.value,
    });
  } catch (error) {
    return failed(error, transactionActionErrorMessages.voidFailed);
  }
  return {
    ok: true,
    transactionAt: null,
    transactionRecordId: validation.value.transactionRecordId,
  };
}

export async function performUpdateBalanceAdjustment(
  formData: FormData,
  loadContext: LoadTransactionWriteContext,
): Promise<TransactionWriteOutcome> {
  const parsed = parseUpdateBalanceAdjustmentForm(formData);
  if (!parsed.success) return rejected(parsed.error.issues[0].message);
  const { currentLedger, transaction } = await loadContext();
  try {
    await transaction.service.updateBalanceAdjustment({
      ledgerId: currentLedger.id,
      ...parsed.data,
    });
  } catch (error) {
    return failed(error, balanceAdjustmentErrorMessages.updateFailed);
  }
  return {
    ok: true,
    transactionAt: parsed.data.transactionAt,
    transactionRecordId: parsed.data.transactionRecordId,
  };
}
