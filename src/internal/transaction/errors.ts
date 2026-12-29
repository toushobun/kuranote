import { transactionItemNoteMaxLength } from "config/transactionItemLimits";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";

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
  [transactionErrorCodes.paymentAccountDuplicate]:
    "同一笔记录不能重复选择相同账户。",
  [transactionErrorCodes.paymentAmountRequired]:
    "选择多个账户时，每个账户的金额都必须填写。",
  [transactionErrorCodes.paymentCurrencyMismatch]: "多个账户的币种必须一致。",
  [transactionErrorCodes.paymentMultiAccountDisabled]:
    "本账本未开启多账户付款，请在账本设置中开启后再选择多个账户。",
  [transactionErrorCodes.paymentMultiAccountNotAllowed]:
    "多个账户时，收入和支出不能混在一起，账户收付方向须与明细一致。",
  [transactionErrorCodes.paymentTotalMismatch]:
    "账户金额合计必须等于明细合计。",
} as const;

export const transactionValidationErrorMessages: Record<
  TransactionValidationErrorCode,
  string
> = {
  [transactionErrorCodes.accountInvalid]: "账户指定不正确。",
  [transactionErrorCodes.amountInvalid]: "金额不能为负数，且最多两位小数。",
  [transactionErrorCodes.transferFeeAmountInvalid]:
    "手续费金额无效，请按转出账户币种重新输入。",
  [transactionErrorCodes.categoryInvalid]: "分类指定不正确。",
  [transactionErrorCodes.dateInvalid]: "发生时间不正确。",
  [transactionErrorCodes.merchantInvalid]: "商家指定不正确。",
  [transactionErrorCodes.noteTooLong]: "备注不能超过 2000 个字符。",
  [transactionErrorCodes.itemNoteTooLong]: `明细备注不能超过 ${transactionItemNoteMaxLength} 个字符。`,
  [transactionErrorCodes.paymentAmountRequired]:
    transactionPaymentMessages[transactionErrorCodes.paymentAmountRequired],
  [transactionErrorCodes.refundLinkInvalid]: "退款关联的支出明细不正确。",
  [transactionErrorCodes.reimbursementLinkInvalid]: "报销目标明细不正确。",
  [transactionErrorCodes.specialStatusInvalid]:
    "特殊状态不正确；待报销只能用于支出明细，结清状态只能由有效退款或报销核销自动派生。",
  [transactionErrorCodes.typeInvalid]: "记账类型不正确。",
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
  updateInvalid: "编辑对象不正确。",
  voidInvalid: "删除对象不正确。",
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
  itemNotFound: "交易明细不存在或已删除。",
  operationFailed: "交易操作失败，请稍后重试。",
  permissionDenied: "没有权限执行此交易操作。",
  recordNotFound: "交易记录不存在或已删除。",
} as const;

/** 交易写入 RPC 返回业务错误时转换出的文案。 */
export const transactionWriteErrorMessages = {
  accountInvalid: "账户信息不正确，请确认后重试。",
  amountInvalid: "金额格式不正确，请确认后重试。",
  transferFeeAmountInvalid: "手续费金额无效，请按转出账户币种重新输入。",
  categoryInvalid: "分类信息不正确，请确认后重试。",
  dateInvalid: "交易时间不正确，请确认后重试。",
  incomeLinkCategoryInvalid: "只有收入明细才能关联报销或退款。",
  incomeLinkConflict: "同一个收入明细不能同时作为退款来源和报销来源。",
  incomeLinksCreateOnly: "报销关联只能在新建收入交易时设置。",
  inputInvalid: "交易内容不正确，请确认后重试。",
  itemsInvalid: "交易明细不正确，请确认后重试。",
  linkedEditForbidden: "已有关联报销或退款的交易暂不能修改或作废。",
  merchantInvalid: "商家信息不正确，请确认后重试。",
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
  linkExchangeRateMissing: "暂无汇率，无法关联不同币种的原支出。",
  refundAllocationInvalid: "退款金额不正确，请重新选择退款明细。",
  refundedItemInvalid: "退款关联的支出明细无效，请重新选择。",
  refundLinkConstraintInvalid: "退款关联的金额或明细不正确，请确认后重试。",
  refundLinkDuplicate: "同一退款收入最多只能关联一条支出明细，请刷新后重试。",
  reimbursementItemUnavailable:
    "待报销明细已被处理或不属于当前账本，请刷新后重试。",
  reimbursementLinkExists: "该支出仍有关联的报销收入，请先解除关联。",
  typeInvalid: "交易类型不正确，请确认后重试。",
} as const;

/** 新增 / 编辑交易时特殊状态与收入关联的业务校验文案。 */
export const transactionSpecialStatusErrorMessages = {
  derivedStatusForbidden: "结算派生状态只能由有效退款或报销核销自动判定。",
  disabled: "当前账本未启用特殊状态功能。",
  incomeLinkConflict: "同一条收入明细不能同时作为报销和退款。",
  incomeLinkIncomeOnly: "报销或退款关联只能设置在收入明细上。",
  incomeLinkSystemCategoryRequired:
    "退款必须使用系统分类「退款」、报销必须使用系统分类「报销」；普通收入不能使用系统分类。",
  pendingReimbursementExpenseOnly: "待报销只能用于支出明细。",
} as const;

/** 交易读取查询专用的稳定错误码，避免仓储里散落字面量。 */
export const transactionLoadErrorCodes = {
  recordRatesLoadFailed: "transaction_record_rates_failed",
} as const;

/** 交易读取查询失败时的文案。 */
export const transactionLoadErrorMessages = {
  dashboardSummaryLoadFailed: "本月收支汇总加载失败，请稍后重试。",
  groupSummariesLoadFailed: "交易分组加载失败，请稍后重试。",
  incomeLinksLoadFailed: "收入关联信息加载失败，请稍后重试。",
  itemsLoadFailed: "交易明细加载失败，请稍后重试。",
  linkedItemLoadFailed: "交易明细读取失败，请稍后重试。",
  membersLoadFailed: "账本成员加载失败，请稍后重试。",
  multiAccountPaymentSettingLoadFailed:
    "账本多账户付款设置读取失败，请稍后重试。",
  paymentsLoadFailed: "付款明细加载失败，请稍后重试。",
  recordersLoadFailed: "交易记录人信息加载失败，请稍后重试。",
  recordLoadFailed: "交易记录读取失败，请稍后重试。",
  recordsLoadFailed: "交易记录加载失败，请稍后重试。",
  specialStatusSettingLoadFailed: "账本特殊状态设置读取失败，请稍后重试。",
} as const;

export const transactionLinkedEditErrorMessages = {
  targetInvalid: "这笔原支出已不能关联，请重新选择。",
  deleteForbidden: "该交易包含已关联的退款 / 报销明细，请先解除关联后再删除。",
  inputInvalid: "关联编辑确认信息不正确，请刷新页面后重试。",
  itemNotEditable: "该明细当前不属于可受控编辑的退款 / 报销关联。",
  itemsInvalid: "交易明细不正确，请刷新页面后重试。",
  itemVersionConflict: "交易明细已被其他操作更新，请刷新后重试。",
  linkBroken: "分类或收支类型会破坏现有退款 / 报销关联。",
  specialStatusLocked:
    "待报销及已结算状态不能直接修改；如需改变业务关系，请先解除关联。",
  unlinkRequired: "该修改会破坏现有退款 / 报销关联，请先解除关联后再修改。",
  versionInvalid: "关联明细版本信息缺失或已过期，请刷新页面后重试。",
} as const;

/** 交易 Server Action 的未知异常兜底与类型指定错误文案。 */
export const transactionActionErrorMessages = {
  createFailed: "交易新增失败，请稍后重试。",
  transferUpdateFailed: "转账更新失败，请稍后重试。",
  typeInvalid: "交易类型指定不正确，请刷新页面后重试。",
  updateFailed: "交易更新失败，请稍后重试。",
  voidFailed: "交易删除失败，请稍后重试。",
} as const;

/** 记账后台上传（#1270）的错误文案。 */
export const queuedTransactionErrorMessages = {
  inputInvalid: "上传内容不完整，请放弃这笔后重新记账。",
  ledgerChanged: "这笔记录属于其他账本，请切换回原来的账本后重试。",
  lookupFailed: "确认上传结果失败，请稍后重试。",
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
  deleteForbidden: "无法删除已关联明细",
} as const;

export const balanceAdjustmentErrorMessages = {
  archivedAccount: "该账户已删除，无法撤销余额调整",
  archivedCreate: "该账户已删除，无法导入余额变更。",
  amountInvalid: "余额变更金额必须非零、绝对值小于 1 万亿且最多两位小数。",
  invalid: "余额调整记录不正确，请刷新页面后重试。",
  dateInvalid:
    transactionValidationErrorMessages[transactionErrorCodes.dateInvalid],
  noteTooLong:
    transactionValidationErrorMessages[transactionErrorCodes.noteTooLong],
  updateFailed: "余额调整更新失败，请稍后重试。",
} as const;

/** 拍照记账 AI 识别（#1517）。 */
export const receiptAiErrorCodes = {
  unavailable: "receipt_ai_unavailable",
  failed: "receipt_ai_failed",
} as const;
export const receiptAiErrorMessages = {
  unavailable: "AI 识别暂时不能用。",
  failed: "AI 识别失败。",
} as const;

export const merchantEntryErrorMessages = {
  invalid: "商家记账查询参数不正确。",
  loadFailed: "商家记账建议加载失败，请稍后重试。",
} as const;
