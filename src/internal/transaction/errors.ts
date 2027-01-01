import { transactionItemNoteMaxLength } from "config/transactionItemLimits";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import { translate } from "i18n/translate";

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
export const transactionPaymentMessages = {
  [transactionErrorCodes.paymentAccountDuplicate]: translate(
    "transactionErrors.transactionPayment.paymentAccountDuplicate",
  ),
  [transactionErrorCodes.paymentAmountRequired]: translate(
    "transactionErrors.transactionPayment.paymentAmountRequired",
  ),
  [transactionErrorCodes.paymentCurrencyMismatch]: translate(
    "transactionErrors.transactionPayment.paymentCurrencyMismatch",
  ),
  [transactionErrorCodes.paymentMultiAccountDisabled]: translate(
    "transactionErrors.transactionPayment.paymentMultiAccountDisabled",
  ),
  [transactionErrorCodes.paymentMultiAccountNotAllowed]: translate(
    "transactionErrors.transactionPayment.paymentMultiAccountNotAllowed",
  ),
  [transactionErrorCodes.paymentTotalMismatch]: translate(
    "transactionErrors.transactionPayment.paymentTotalMismatch",
  ),
} as const;

export const transactionValidationErrorMessages: Record<
  TransactionValidationErrorCode,
  string
> = {
  [transactionErrorCodes.accountInvalid]: translate(
    "transactionErrors.transactionValidationError.accountInvalid",
  ),
  [transactionErrorCodes.amountInvalid]: translate(
    "transactionErrors.transactionValidationError.amountInvalid",
  ),
  [transactionErrorCodes.transferFeeAmountInvalid]: translate(
    "transactionErrors.transactionValidationError.transferFeeAmountInvalid",
  ),
  [transactionErrorCodes.categoryInvalid]: translate(
    "transactionErrors.transactionValidationError.categoryInvalid",
  ),
  [transactionErrorCodes.dateInvalid]: translate(
    "transactionErrors.transactionValidationError.dateInvalid",
  ),
  [transactionErrorCodes.merchantInvalid]: translate(
    "transactionErrors.transactionValidationError.merchantInvalid",
  ),
  [transactionErrorCodes.noteTooLong]: translate(
    "transactionErrors.transactionValidationError.noteTooLong",
  ),
  [transactionErrorCodes.itemNoteTooLong]: translate(
    "transactionErrors.transactionValidationError.itemNoteTooLong",
    { transactionItemNoteMaxLength: String(transactionItemNoteMaxLength) },
  ),
  [transactionErrorCodes.paymentAmountRequired]:
    transactionPaymentMessages[transactionErrorCodes.paymentAmountRequired],
  [transactionErrorCodes.refundLinkInvalid]: translate(
    "transactionErrors.transactionValidationError.refundLinkInvalid",
  ),
  [transactionErrorCodes.reimbursementLinkInvalid]: translate(
    "transactionErrors.transactionValidationError.reimbursementLinkInvalid",
  ),
  [transactionErrorCodes.specialStatusInvalid]: translate(
    "transactionErrors.transactionValidationError.specialStatusInvalid",
  ),
  [transactionErrorCodes.typeInvalid]: translate(
    "transactionErrors.transactionValidationError.typeInvalid",
  ),
};

/** `validateTransactionPayments` 校验失败时的文案，供 Service 抛出 ValidationError 使用。 */
export const transactionPaymentValidationErrorMessages: Record<
  TransactionPaymentValidationErrorCode,
  string
> = {
  [transactionErrorCodes.accountInvalid]:
    transactionValidationErrorMessages[transactionErrorCodes.accountInvalid],
  [transactionErrorCodes.amountInvalid]:
    transactionValidationErrorMessages[transactionErrorCodes.amountInvalid],
  [transactionErrorCodes.paymentAccountDuplicate]:
    transactionPaymentMessages[transactionErrorCodes.paymentAccountDuplicate],
  [transactionErrorCodes.paymentAmountRequired]:
    transactionPaymentMessages[transactionErrorCodes.paymentAmountRequired],
  [transactionErrorCodes.paymentCurrencyMismatch]:
    transactionPaymentMessages[transactionErrorCodes.paymentCurrencyMismatch],
  [transactionErrorCodes.paymentMultiAccountDisabled]:
    transactionPaymentMessages[
      transactionErrorCodes.paymentMultiAccountDisabled
    ],
  [transactionErrorCodes.paymentMultiAccountNotAllowed]:
    transactionPaymentMessages[
      transactionErrorCodes.paymentMultiAccountNotAllowed
    ],
  [transactionErrorCodes.paymentTotalMismatch]:
    transactionPaymentMessages[transactionErrorCodes.paymentTotalMismatch],
};

/** 编辑 / 删除对象本身不正确时的文案。 */
export const transactionTargetErrorMessages = {
  updateInvalid: translate(
    "transactionErrors.transactionTargetError.updateInvalid",
  ),
  voidInvalid: translate(
    "transactionErrors.transactionTargetError.voidInvalid",
  ),
} as const;

/** 编辑交易表单解析可能返回的错误码与文案。只按码组合引用，不复制文案。 */
export const updateTransactionValidationErrorMessages: Record<
  UpdateTransactionValidationErrorCode,
  string
> = {
  ...transactionValidationErrorMessages,
  [transactionErrorCodes.updateInvalid]:
    transactionTargetErrorMessages.updateInvalid,
};

/** 删除交易表单解析可能返回的错误码与文案。只按码引用，不复制文案。 */
export const voidTransactionValidationErrorMessages: Record<
  VoidTransactionValidationErrorCode,
  string
> = {
  [transactionErrorCodes.voidInvalid]:
    transactionTargetErrorMessages.voidInvalid,
};

/** 交易模块各层共用的登录、权限、对象存在性与未知失败兜底文案。 */
export const transactionAccessErrorMessages = {
  authRequired: sharedErrorMessages.authRequired,
  itemNotFound: translate(
    "transactionErrors.transactionAccessError.itemNotFound",
  ),
  operationFailed: translate(
    "transactionErrors.transactionAccessError.operationFailed",
  ),
  permissionDenied: translate(
    "transactionErrors.transactionAccessError.permissionDenied",
  ),
  recordNotFound: translate(
    "transactionErrors.transactionAccessError.recordNotFound",
  ),
} as const;

/** 交易写入 RPC 返回业务错误时转换出的文案。 */
export const transactionWriteErrorMessages = {
  accountInvalid: translate(
    "transactionErrors.transactionWriteError.accountInvalid",
  ),
  amountInvalid: translate(
    "transactionErrors.transactionWriteError.amountInvalid",
  ),
  transferFeeAmountInvalid: translate(
    "transactionErrors.transactionWriteError.transferFeeAmountInvalid",
  ),
  categoryInvalid: translate(
    "transactionErrors.transactionWriteError.categoryInvalid",
  ),
  dateInvalid: translate("transactionErrors.transactionWriteError.dateInvalid"),
  incomeLinkCategoryInvalid: translate(
    "transactionErrors.transactionWriteError.incomeLinkCategoryInvalid",
  ),
  incomeLinkConflict: translate(
    "transactionErrors.transactionWriteError.incomeLinkConflict",
  ),
  incomeLinksCreateOnly: translate(
    "transactionErrors.transactionWriteError.incomeLinksCreateOnly",
  ),
  inputInvalid: translate(
    "transactionErrors.transactionWriteError.inputInvalid",
  ),
  itemsInvalid: translate(
    "transactionErrors.transactionWriteError.itemsInvalid",
  ),
  linkedEditForbidden: translate(
    "transactionErrors.transactionWriteError.linkedEditForbidden",
  ),
  merchantInvalid: translate(
    "transactionErrors.transactionWriteError.merchantInvalid",
  ),
  paymentAccountDuplicate:
    transactionPaymentMessages[transactionErrorCodes.paymentAccountDuplicate],
  paymentAmountRequired:
    transactionPaymentMessages[transactionErrorCodes.paymentAmountRequired],
  paymentCurrencyMismatch:
    transactionPaymentMessages[transactionErrorCodes.paymentCurrencyMismatch],
  paymentMultiAccountDisabled:
    transactionPaymentMessages[
      transactionErrorCodes.paymentMultiAccountDisabled
    ],
  paymentMultiAccountNotAllowed:
    transactionPaymentMessages[
      transactionErrorCodes.paymentMultiAccountNotAllowed
    ],
  paymentTotalMismatch:
    transactionPaymentMessages[transactionErrorCodes.paymentTotalMismatch],
  linkExchangeRateMissing: translate(
    "transactionErrors.transactionWriteError.linkExchangeRateMissing",
  ),
  refundAllocationInvalid: translate(
    "transactionErrors.transactionWriteError.refundAllocationInvalid",
  ),
  refundedItemInvalid: translate(
    "transactionErrors.transactionWriteError.refundedItemInvalid",
  ),
  refundLinkConstraintInvalid: translate(
    "transactionErrors.transactionWriteError.refundLinkConstraintInvalid",
  ),
  refundLinkDuplicate: translate(
    "transactionErrors.transactionWriteError.refundLinkDuplicate",
  ),
  reimbursementItemUnavailable: translate(
    "transactionErrors.transactionWriteError.reimbursementItemUnavailable",
  ),
  reimbursementLinkExists: translate(
    "transactionErrors.transactionWriteError.reimbursementLinkExists",
  ),
  typeInvalid: translate("transactionErrors.transactionWriteError.typeInvalid"),
} as const;

/** 新增 / 编辑交易时特殊状态与收入关联的业务校验文案。 */
export const transactionSpecialStatusErrorMessages = {
  derivedStatusForbidden: translate(
    "transactionErrors.transactionSpecialStatusError.derivedStatusForbidden",
  ),
  disabled: translate(
    "transactionErrors.transactionSpecialStatusError.disabled",
  ),
  incomeLinkConflict: translate(
    "transactionErrors.transactionSpecialStatusError.incomeLinkConflict",
  ),
  incomeLinkIncomeOnly: translate(
    "transactionErrors.transactionSpecialStatusError.incomeLinkIncomeOnly",
  ),
  incomeLinkSystemCategoryRequired: translate(
    "transactionErrors.transactionSpecialStatusError.incomeLinkSystemCategoryRequired",
  ),
  pendingReimbursementExpenseOnly: translate(
    "transactionErrors.transactionSpecialStatusError.pendingReimbursementExpenseOnly",
  ),
} as const;

/** 交易读取查询专用的稳定错误码，避免仓储里散落字面量。 */
export const transactionLoadErrorCodes = {
  recordRatesLoadFailed: "transaction_record_rates_failed",
} as const;

/** 交易读取查询失败时的文案。 */
export const transactionLoadErrorMessages = {
  dashboardSummaryLoadFailed: translate(
    "transactionErrors.transactionLoadError.dashboardSummaryLoadFailed",
  ),
  groupSummariesLoadFailed: translate(
    "transactionErrors.transactionLoadError.groupSummariesLoadFailed",
  ),
  incomeLinksLoadFailed: translate(
    "transactionErrors.transactionLoadError.incomeLinksLoadFailed",
  ),
  itemsLoadFailed: translate(
    "transactionErrors.transactionLoadError.itemsLoadFailed",
  ),
  linkedItemLoadFailed: translate(
    "transactionErrors.transactionLoadError.linkedItemLoadFailed",
  ),
  membersLoadFailed: translate(
    "transactionErrors.transactionLoadError.membersLoadFailed",
  ),
  multiAccountPaymentSettingLoadFailed: translate(
    "transactionErrors.transactionLoadError.multiAccountPaymentSettingLoadFailed",
  ),
  paymentsLoadFailed: translate(
    "transactionErrors.transactionLoadError.paymentsLoadFailed",
  ),
  recordersLoadFailed: translate(
    "transactionErrors.transactionLoadError.recordersLoadFailed",
  ),
  recordLoadFailed: translate(
    "transactionErrors.transactionLoadError.recordLoadFailed",
  ),
  recordsLoadFailed: translate(
    "transactionErrors.transactionLoadError.recordsLoadFailed",
  ),
  specialStatusSettingLoadFailed: translate(
    "transactionErrors.transactionLoadError.specialStatusSettingLoadFailed",
  ),
} as const;

export const transactionLinkedEditErrorMessages = {
  targetInvalid: translate(
    "transactionErrors.transactionLinkedEditError.targetInvalid",
  ),
  deleteForbidden: translate(
    "transactionErrors.transactionLinkedEditError.deleteForbidden",
  ),
  inputInvalid: translate(
    "transactionErrors.transactionLinkedEditError.inputInvalid",
  ),
  itemNotEditable: translate(
    "transactionErrors.transactionLinkedEditError.itemNotEditable",
  ),
  itemsInvalid: translate(
    "transactionErrors.transactionLinkedEditError.itemsInvalid",
  ),
  itemVersionConflict: translate(
    "transactionErrors.transactionLinkedEditError.itemVersionConflict",
  ),
  linkBroken: translate(
    "transactionErrors.transactionLinkedEditError.linkBroken",
  ),
  specialStatusLocked: translate(
    "transactionErrors.transactionLinkedEditError.specialStatusLocked",
  ),
  unlinkRequired: translate(
    "transactionErrors.transactionLinkedEditError.unlinkRequired",
  ),
  versionInvalid: translate(
    "transactionErrors.transactionLinkedEditError.versionInvalid",
  ),
} as const;

/** 交易 Server Action 的未知异常兜底与类型指定错误文案。 */
export const transactionActionErrorMessages = {
  createFailed: translate(
    "transactionErrors.transactionActionError.createFailed",
  ),
  transferUpdateFailed: translate(
    "transactionErrors.transactionActionError.transferUpdateFailed",
  ),
  typeInvalid: translate(
    "transactionErrors.transactionActionError.typeInvalid",
  ),
  updateFailed: translate(
    "transactionErrors.transactionActionError.updateFailed",
  ),
  voidFailed: translate("transactionErrors.transactionActionError.voidFailed"),
} as const;

/** 记账后台上传（#1270）的错误文案。 */
export const queuedTransactionErrorMessages = {
  inputInvalid: translate(
    "transactionErrors.queuedTransactionError.inputInvalid",
  ),
  ledgerChanged: translate(
    "transactionErrors.queuedTransactionError.ledgerChanged",
  ),
  lookupFailed: translate(
    "transactionErrors.queuedTransactionError.lookupFailed",
  ),
} as const;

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

export const transactionLinkedEditErrorTitles = {
  deleteForbidden: translate(
    "transactionErrors.transactionLinkedEditErrorTitles.deleteForbidden",
  ),
} as const;

export const balanceAdjustmentErrorMessages = {
  archivedAccount: translate(
    "transactionErrors.balanceAdjustmentError.archivedAccount",
  ),
  archivedCreate: translate(
    "transactionErrors.balanceAdjustmentError.archivedCreate",
  ),
  amountInvalid: translate(
    "transactionErrors.balanceAdjustmentError.amountInvalid",
  ),
  invalid: translate("transactionErrors.balanceAdjustmentError.invalid"),
  dateInvalid:
    transactionValidationErrorMessages[transactionErrorCodes.dateInvalid],
  noteTooLong:
    transactionValidationErrorMessages[transactionErrorCodes.noteTooLong],
  updateFailed: translate(
    "transactionErrors.balanceAdjustmentError.updateFailed",
  ),
} as const;

/** 拍照记账 AI 识别（#1517）。 */
export const receiptAiErrorCodes = {
  unavailable: "receipt_ai_unavailable",
  failed: "receipt_ai_failed",
} as const;
export const receiptAiErrorMessages = {
  unavailable: translate("transactionErrors.receiptAiError.unavailable"),
  failed: translate("transactionErrors.receiptAiError.failed"),
} as const;

export const merchantEntryErrorMessages = {
  invalid: translate("transactionErrors.merchantEntryError.invalid"),
  loadFailed: translate("transactionErrors.merchantEntryError.loadFailed"),
} as const;
