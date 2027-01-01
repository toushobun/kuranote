import { transactionItemNoteMaxLength } from "config/transactionItemLimits";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import { translate } from "i18n/translate";
import {
  mergeTranslatedMessages,
  translatedMessages,
} from "i18n/translatedMessages";

export const transactionErrorCodes = {
  balanceAdjustmentAccountArchived: "balance_adjustment_account_archived",
  accountInvalid: "account_invalid",
  amountInvalid: "amount_invalid",
  transferFeeAmountInvalid: "transfer_fee_amount_invalid",
  categoryInvalid: "category_invalid",
  createFailed: "create_failed",
  dateInvalid: "date_invalid",
  incomeLinkCategoryInvalid: "income_link_category_invalid",
  // 只约束同一收入明细不能同时作为退款来源和报销来源。
  incomeLinkConflict: "income_link_conflict",
  ledgerInvalid: "ledger_invalid",
  linkedDeleteForbidden: "linked_delete_forbidden",
  linkedEditRequiresUnlink: "linked_edit_requires_unlink",
  linkedVersionInvalid: "linked_version_invalid",
  merchantInvalid: "merchant_invalid",
  noteTooLong: "note_too_long",
  itemNoteTooLong: "item_note_too_long",
  // 付款明细（#834 子 Issue 2）：与数据库延迟约束触发器使用相同的稳定 code。
  paymentAccountDuplicate: "payment_account_duplicate",
  paymentAmountRequired: "payment_amount_required",
  paymentCurrencyMismatch: "payment_currency_mismatch",
  // 账本未开启多账户付款（#931）时，超过 1 个付款账户被拒绝。
  paymentMultiAccountDisabled: "payment_multi_account_disabled",
  paymentMultiAccountNotAllowed: "payment_multi_account_not_allowed",
  paymentTotalMismatch: "payment_total_mismatch",
  refundLinkInvalid: "refund_link_invalid",
  reimbursementLinkInvalid: "reimbursement_link_invalid",
  permissionDenied: "permission_denied",
  specialStatusInvalid: "special_status_invalid",
  typeInvalid: "type_invalid",
  recordNotFound: "record_not_found",
  updateFailed: "update_failed",
  updateInvalid: "update_invalid",
  voidFailed: "void_failed",
  voidInvalid: "void_invalid",
} as const;

export type TransactionValidationErrorCode =
  | typeof transactionErrorCodes.accountInvalid
  | typeof transactionErrorCodes.amountInvalid
  | typeof transactionErrorCodes.transferFeeAmountInvalid
  | typeof transactionErrorCodes.categoryInvalid
  | typeof transactionErrorCodes.dateInvalid
  | typeof transactionErrorCodes.merchantInvalid
  | typeof transactionErrorCodes.noteTooLong
  | typeof transactionErrorCodes.itemNoteTooLong
  | typeof transactionErrorCodes.paymentAmountRequired
  | typeof transactionErrorCodes.refundLinkInvalid
  | typeof transactionErrorCodes.reimbursementLinkInvalid
  | typeof transactionErrorCodes.specialStatusInvalid
  | typeof transactionErrorCodes.typeInvalid;

/**
 * `validateTransactionPayments`（util/，纯函数）可能返回的错误码。
 * 与 Repository 的 RPC 错误码映射共用同一组稳定 code。
 */
export type TransactionPaymentValidationErrorCode =
  | typeof transactionErrorCodes.accountInvalid
  | typeof transactionErrorCodes.amountInvalid
  | typeof transactionErrorCodes.paymentAccountDuplicate
  | typeof transactionErrorCodes.paymentAmountRequired
  | typeof transactionErrorCodes.paymentCurrencyMismatch
  | typeof transactionErrorCodes.paymentMultiAccountDisabled
  | typeof transactionErrorCodes.paymentMultiAccountNotAllowed
  | typeof transactionErrorCodes.paymentTotalMismatch;

export type UpdateTransactionValidationErrorCode =
  | TransactionValidationErrorCode
  | typeof transactionErrorCodes.updateInvalid;

export type VoidTransactionValidationErrorCode =
  typeof transactionErrorCodes.voidInvalid;

export type TransactionServiceErrorCode =
  | typeof transactionErrorCodes.createFailed
  | typeof transactionErrorCodes.permissionDenied
  | typeof transactionErrorCodes.updateFailed
  | typeof transactionErrorCodes.voidFailed;

/**
 * 付款明细（#834 子 Issue 2）校验文案的唯一权威定义；
 * 由 `transactionValidationErrorMessages`（Service 内 `validateTransactionPayments`
 * 抛出）与 `transactionWriteErrorMessages`（Repository 映射数据库延迟约束错误码）
 * 共同引用，不重复书写字面量。
 */
export const transactionPaymentMessages = translatedMessages({
  [transactionErrorCodes.paymentAccountDuplicate]:
    "transactionErrors.transactionPayment.paymentAccountDuplicate",
  [transactionErrorCodes.paymentAmountRequired]:
    "transactionErrors.transactionPayment.paymentAmountRequired",
  [transactionErrorCodes.paymentCurrencyMismatch]:
    "transactionErrors.transactionPayment.paymentCurrencyMismatch",
  [transactionErrorCodes.paymentMultiAccountDisabled]:
    "transactionErrors.transactionPayment.paymentMultiAccountDisabled",
  [transactionErrorCodes.paymentMultiAccountNotAllowed]:
    "transactionErrors.transactionPayment.paymentMultiAccountNotAllowed",
  [transactionErrorCodes.paymentTotalMismatch]:
    "transactionErrors.transactionPayment.paymentTotalMismatch",
});

export const transactionValidationErrorMessages: Record<
  TransactionValidationErrorCode,
  string
> = {
  get [transactionErrorCodes.accountInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.accountInvalid",
    );
  },
  get [transactionErrorCodes.amountInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.amountInvalid",
    );
  },
  get [transactionErrorCodes.transferFeeAmountInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.transferFeeAmountInvalid",
    );
  },
  get [transactionErrorCodes.categoryInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.categoryInvalid",
    );
  },
  get [transactionErrorCodes.dateInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.dateInvalid",
    );
  },
  get [transactionErrorCodes.merchantInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.merchantInvalid",
    );
  },
  get [transactionErrorCodes.noteTooLong]() {
    return translate(
      "transactionErrors.transactionValidationError.noteTooLong",
    );
  },
  get [transactionErrorCodes.itemNoteTooLong]() {
    return translate(
      "transactionErrors.transactionValidationError.itemNoteTooLong",
      { transactionItemNoteMaxLength: String(transactionItemNoteMaxLength) },
    );
  },
  get [transactionErrorCodes.paymentAmountRequired]() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentAmountRequired
    ];
  },
  get [transactionErrorCodes.refundLinkInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.refundLinkInvalid",
    );
  },
  get [transactionErrorCodes.reimbursementLinkInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.reimbursementLinkInvalid",
    );
  },
  get [transactionErrorCodes.specialStatusInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.specialStatusInvalid",
    );
  },
  get [transactionErrorCodes.typeInvalid]() {
    return translate(
      "transactionErrors.transactionValidationError.typeInvalid",
    );
  },
};

/** `validateTransactionPayments` 校验失败时的文案，供 Service 抛出 ValidationError 使用。 */
export const transactionPaymentValidationErrorMessages: Record<
  TransactionPaymentValidationErrorCode,
  string
> = {
  get [transactionErrorCodes.accountInvalid]() {
    return transactionValidationErrorMessages[
      transactionErrorCodes.accountInvalid
    ];
  },
  get [transactionErrorCodes.amountInvalid]() {
    return transactionValidationErrorMessages[
      transactionErrorCodes.amountInvalid
    ];
  },
  get [transactionErrorCodes.paymentAccountDuplicate]() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentAccountDuplicate
    ];
  },
  get [transactionErrorCodes.paymentAmountRequired]() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentAmountRequired
    ];
  },
  get [transactionErrorCodes.paymentCurrencyMismatch]() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentCurrencyMismatch
    ];
  },
  get [transactionErrorCodes.paymentMultiAccountDisabled]() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentMultiAccountDisabled
    ];
  },
  get [transactionErrorCodes.paymentMultiAccountNotAllowed]() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentMultiAccountNotAllowed
    ];
  },
  get [transactionErrorCodes.paymentTotalMismatch]() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentTotalMismatch
    ];
  },
};

/** 编辑 / 删除对象本身不正确时的文案。 */
export const transactionTargetErrorMessages = translatedMessages({
  updateInvalid: "transactionErrors.transactionTargetError.updateInvalid",
  voidInvalid: "transactionErrors.transactionTargetError.voidInvalid",
});

/** 编辑交易表单解析可能返回的错误码与文案。只按码组合引用，不复制文案。 */
export const updateTransactionValidationErrorMessages: Record<
  UpdateTransactionValidationErrorCode,
  string
> = mergeTranslatedMessages(transactionValidationErrorMessages, {
  get [transactionErrorCodes.updateInvalid]() {
    return transactionTargetErrorMessages.updateInvalid;
  },
});

/** 删除交易表单解析可能返回的错误码与文案。只按码引用，不复制文案。 */
export const voidTransactionValidationErrorMessages: Record<
  VoidTransactionValidationErrorCode,
  string
> = {
  get [transactionErrorCodes.voidInvalid]() {
    return transactionTargetErrorMessages.voidInvalid;
  },
};

/** 交易模块各层共用的登录、权限、对象存在性与未知失败兜底文案。 */
export const transactionAccessErrorMessages = {
  get authRequired() {
    return sharedErrorMessages.authRequired;
  },
  get itemNotFound() {
    return translate("transactionErrors.transactionAccessError.itemNotFound");
  },
  get operationFailed() {
    return translate(
      "transactionErrors.transactionAccessError.operationFailed",
    );
  },
  get permissionDenied() {
    return translate(
      "transactionErrors.transactionAccessError.permissionDenied",
    );
  },
  get recordNotFound() {
    return translate("transactionErrors.transactionAccessError.recordNotFound");
  },
} as const;

/** 交易写入 RPC 返回业务错误时转换出的文案。 */
export const transactionWriteErrorMessages = {
  get accountInvalid() {
    return translate("transactionErrors.transactionWriteError.accountInvalid");
  },
  get amountInvalid() {
    return translate("transactionErrors.transactionWriteError.amountInvalid");
  },
  get transferFeeAmountInvalid() {
    return translate(
      "transactionErrors.transactionWriteError.transferFeeAmountInvalid",
    );
  },
  get categoryInvalid() {
    return translate("transactionErrors.transactionWriteError.categoryInvalid");
  },
  get dateInvalid() {
    return translate("transactionErrors.transactionWriteError.dateInvalid");
  },
  get incomeLinkCategoryInvalid() {
    return translate(
      "transactionErrors.transactionWriteError.incomeLinkCategoryInvalid",
    );
  },
  get incomeLinkConflict() {
    return translate(
      "transactionErrors.transactionWriteError.incomeLinkConflict",
    );
  },
  get incomeLinksCreateOnly() {
    return translate(
      "transactionErrors.transactionWriteError.incomeLinksCreateOnly",
    );
  },
  get inputInvalid() {
    return translate("transactionErrors.transactionWriteError.inputInvalid");
  },
  get itemsInvalid() {
    return translate("transactionErrors.transactionWriteError.itemsInvalid");
  },
  get linkedEditForbidden() {
    return translate(
      "transactionErrors.transactionWriteError.linkedEditForbidden",
    );
  },
  get merchantInvalid() {
    return translate("transactionErrors.transactionWriteError.merchantInvalid");
  },
  get paymentAccountDuplicate() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentAccountDuplicate
    ];
  },
  get paymentAmountRequired() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentAmountRequired
    ];
  },
  get paymentCurrencyMismatch() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentCurrencyMismatch
    ];
  },
  get paymentMultiAccountDisabled() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentMultiAccountDisabled
    ];
  },
  get paymentMultiAccountNotAllowed() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentMultiAccountNotAllowed
    ];
  },
  get paymentTotalMismatch() {
    return transactionPaymentMessages[
      transactionErrorCodes.paymentTotalMismatch
    ];
  },
  get linkExchangeRateMissing() {
    return translate(
      "transactionErrors.transactionWriteError.linkExchangeRateMissing",
    );
  },
  get refundAllocationInvalid() {
    return translate(
      "transactionErrors.transactionWriteError.refundAllocationInvalid",
    );
  },
  get refundedItemInvalid() {
    return translate(
      "transactionErrors.transactionWriteError.refundedItemInvalid",
    );
  },
  get refundLinkConstraintInvalid() {
    return translate(
      "transactionErrors.transactionWriteError.refundLinkConstraintInvalid",
    );
  },
  get refundLinkDuplicate() {
    return translate(
      "transactionErrors.transactionWriteError.refundLinkDuplicate",
    );
  },
  get reimbursementItemUnavailable() {
    return translate(
      "transactionErrors.transactionWriteError.reimbursementItemUnavailable",
    );
  },
  get reimbursementLinkExists() {
    return translate(
      "transactionErrors.transactionWriteError.reimbursementLinkExists",
    );
  },
  get typeInvalid() {
    return translate("transactionErrors.transactionWriteError.typeInvalid");
  },
} as const;

/** 新增 / 编辑交易时特殊状态与收入关联的业务校验文案。 */
export const transactionSpecialStatusErrorMessages = translatedMessages({
  derivedStatusForbidden:
    "transactionErrors.transactionSpecialStatusError.derivedStatusForbidden",
  disabled: "transactionErrors.transactionSpecialStatusError.disabled",
  incomeLinkConflict:
    "transactionErrors.transactionSpecialStatusError.incomeLinkConflict",
  incomeLinkIncomeOnly:
    "transactionErrors.transactionSpecialStatusError.incomeLinkIncomeOnly",
  incomeLinkSystemCategoryRequired:
    "transactionErrors.transactionSpecialStatusError.incomeLinkSystemCategoryRequired",
  pendingReimbursementExpenseOnly:
    "transactionErrors.transactionSpecialStatusError.pendingReimbursementExpenseOnly",
});

/** 交易读取查询专用的稳定错误码，避免仓储里散落字面量。 */
export const transactionLoadErrorCodes = {
  recordRatesLoadFailed: "transaction_record_rates_failed",
} as const;

/** 交易读取查询失败时的文案。 */
export const transactionLoadErrorMessages = translatedMessages({
  dashboardSummaryLoadFailed:
    "transactionErrors.transactionLoadError.dashboardSummaryLoadFailed",
  groupSummariesLoadFailed:
    "transactionErrors.transactionLoadError.groupSummariesLoadFailed",
  incomeLinksLoadFailed:
    "transactionErrors.transactionLoadError.incomeLinksLoadFailed",
  itemsLoadFailed: "transactionErrors.transactionLoadError.itemsLoadFailed",
  linkedItemLoadFailed:
    "transactionErrors.transactionLoadError.linkedItemLoadFailed",
  membersLoadFailed: "transactionErrors.transactionLoadError.membersLoadFailed",
  multiAccountPaymentSettingLoadFailed:
    "transactionErrors.transactionLoadError.multiAccountPaymentSettingLoadFailed",
  paymentsLoadFailed:
    "transactionErrors.transactionLoadError.paymentsLoadFailed",
  recordersLoadFailed:
    "transactionErrors.transactionLoadError.recordersLoadFailed",
  recordLoadFailed: "transactionErrors.transactionLoadError.recordLoadFailed",
  recordsLoadFailed: "transactionErrors.transactionLoadError.recordsLoadFailed",
  specialStatusSettingLoadFailed:
    "transactionErrors.transactionLoadError.specialStatusSettingLoadFailed",
});

export const transactionLinkedEditErrorMessages = translatedMessages({
  targetInvalid: "transactionErrors.transactionLinkedEditError.targetInvalid",
  deleteForbidden:
    "transactionErrors.transactionLinkedEditError.deleteForbidden",
  inputInvalid: "transactionErrors.transactionLinkedEditError.inputInvalid",
  itemNotEditable:
    "transactionErrors.transactionLinkedEditError.itemNotEditable",
  itemsInvalid: "transactionErrors.transactionLinkedEditError.itemsInvalid",
  itemVersionConflict:
    "transactionErrors.transactionLinkedEditError.itemVersionConflict",
  linkBroken: "transactionErrors.transactionLinkedEditError.linkBroken",
  specialStatusLocked:
    "transactionErrors.transactionLinkedEditError.specialStatusLocked",
  unlinkRequired: "transactionErrors.transactionLinkedEditError.unlinkRequired",
  versionInvalid: "transactionErrors.transactionLinkedEditError.versionInvalid",
});

/** 交易 Server Action 的未知异常兜底与类型指定错误文案。 */
export const transactionActionErrorMessages = translatedMessages({
  createFailed: "transactionErrors.transactionActionError.createFailed",
  transferUpdateFailed:
    "transactionErrors.transactionActionError.transferUpdateFailed",
  typeInvalid: "transactionErrors.transactionActionError.typeInvalid",
  updateFailed: "transactionErrors.transactionActionError.updateFailed",
  voidFailed: "transactionErrors.transactionActionError.voidFailed",
});

/** 记账后台上传（#1270）的错误文案。 */
export const queuedTransactionErrorMessages = translatedMessages({
  inputInvalid: "transactionErrors.queuedTransactionError.inputInvalid",
  ledgerChanged: "transactionErrors.queuedTransactionError.ledgerChanged",
  lookupFailed: "transactionErrors.queuedTransactionError.lookupFailed",
});

/**
 * Server Action 失败态中前端需要按错误码分支的稳定业务码（通过 errorCode 字段返回）。
 * 其余错误只返回 error 文案，不对前端暴露错误码。
 */
export const transactionActionErrorCodes = [
  transactionErrorCodes.linkedDeleteForbidden,
] as const;

export type TransactionActionErrorCode =
  (typeof transactionActionErrorCodes)[number];

export function toTransactionActionErrorCode(
  code: string,
): TransactionActionErrorCode | undefined {
  return transactionActionErrorCodes.find((actionCode) => actionCode === code);
}

export const transactionLinkedEditErrorTitles = translatedMessages({
  deleteForbidden:
    "transactionErrors.transactionLinkedEditErrorTitles.deleteForbidden",
});

export const balanceAdjustmentErrorMessages = {
  get archivedAccount() {
    return translate(
      "transactionErrors.balanceAdjustmentError.archivedAccount",
    );
  },
  get archivedCreate() {
    return translate("transactionErrors.balanceAdjustmentError.archivedCreate");
  },
  get amountInvalid() {
    return translate("transactionErrors.balanceAdjustmentError.amountInvalid");
  },
  get invalid() {
    return translate("transactionErrors.balanceAdjustmentError.invalid");
  },
  get dateInvalid() {
    return transactionValidationErrorMessages[
      transactionErrorCodes.dateInvalid
    ];
  },
  get noteTooLong() {
    return transactionValidationErrorMessages[
      transactionErrorCodes.noteTooLong
    ];
  },
  get updateFailed() {
    return translate("transactionErrors.balanceAdjustmentError.updateFailed");
  },
} as const;

/** 拍照记账 AI 识别（#1517）。 */
export const receiptAiErrorCodes = {
  unavailable: "receipt_ai_unavailable",
  failed: "receipt_ai_failed",
} as const;
export const receiptAiErrorMessages = translatedMessages({
  unavailable: "transactionErrors.receiptAiError.unavailable",
  failed: "transactionErrors.receiptAiError.failed",
});

export const merchantEntryErrorMessages = translatedMessages({
  invalid: "transactionErrors.merchantEntryError.invalid",
  loadFailed: "transactionErrors.merchantEntryError.loadFailed",
});
