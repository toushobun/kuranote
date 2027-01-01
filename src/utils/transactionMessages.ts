import { translate } from "i18n/translate";

export const transactionFormValidationMessages = {
  accountRequired: translate(
    "transactionMessages.transactionFormValidation.accountRequired",
  ),
  amountInvalid: translate(
    "transactionMessages.transactionFormValidation.amountInvalid",
  ),
  categoryRequired: translate(
    "transactionMessages.transactionFormValidation.categoryRequired",
  ),
} as const;

export const transactionAmountMessages = {
  netAmount: translate("transactionMessages.transactionAmount.netAmount"),
  originalAmount: translate(
    "transactionMessages.transactionAmount.originalAmount",
  ),
} as const;

export const transactionCategorySummaryMessages = {
  more: translate("transactionMessages.transactionCategorySummary.more"),
  separator: "、",
} as const;

// 多账户记录（#834 / #914）：列表账户位置与「共同支付」标识。金额参数为已格式化的「币种符号 + 金额」。
export const transactionSharedPaymentMessages = {
  groupSummary: (count: number, recordTotal: string) =>
    translate("transactionMessages.transactionSharedPayment.groupSummary", {
      count: String(count),
      recordTotal,
    }),
  multipleAccounts: (firstAccountName: string, accountCount: number) =>
    translate("transactionMessages.transactionSharedPayment.multipleAccounts", {
      firstAccountName,
      accountCount: String(accountCount),
    }),
  recordTotal: (recordTotal: string) =>
    translate("transactionMessages.transactionSharedPayment.recordTotal", {
      recordTotal,
    }),
} as const;

// 编辑页有限制时显示只读详情（#928），顶部按限制原因显示提示。
export const transactionEditRestrictionMessages = {
  archivedAccount: translate(
    "transactionMessages.transactionEditRestriction.archivedAccount",
  ),
  linked: translate("transactionMessages.transactionEditRestriction.linked"),
  pageTitle: translate(
    "transactionMessages.transactionEditRestriction.pageTitle",
  ),
  permission: translate(
    "transactionMessages.transactionEditRestriction.permission",
  ),
  title: translate("transactionMessages.transactionEditRestriction.title"),
} as const;

export const transactionListPageErrorMessages = {
  initialLoadFailed: translate(
    "transactionMessages.transactionListPageError.initialLoadFailed",
  ),
} as const;

export const transactionSearchPageErrorMessages = {
  initialLoadFailed: translate(
    "transactionMessages.transactionSearchPageError.initialLoadFailed",
  ),
} as const;

// 多账户付款（#834 / #915）。金额参数为已格式化的「币种符号 + 金额」。
export const transactionPaymentFieldsMessages = {
  addPayment: (income: boolean) =>
    translate("transactionMessages.transactionPaymentFields.addPayment", {
      income: String(income),
    }),
  categoryTypeRestricted: translate(
    "transactionMessages.transactionPaymentFields.categoryTypeRestricted",
  ),
  difference: (difference: string) =>
    translate("transactionMessages.transactionPaymentFields.difference", {
      difference,
    }),
  reconciliation: (
    paymentTotal: string,
    itemTotal: string,
    income: boolean,
    balanced = false,
  ) =>
    translate("transactionMessages.transactionPaymentFields.reconciliation", {
      balanced: String(balanced),
      income: String(income),
      itemTotal,
      paymentTotal,
    }),
  removePayment: (index: number, income: boolean) =>
    translate("transactionMessages.transactionPaymentFields.removePayment", {
      income: String(income),
      index: String(index),
    }),
} as const;

export type TransactionLinkKind = "refund" | "reimbursement";

export const transactionLinkPickerMessages = {
  loading: translate("transactionMessages.transactionLinkPicker.loading"),
  refundLoadFailed: translate(
    "transactionMessages.transactionLinkPicker.refundLoadFailed",
  ),
  reimbursementLoadFailed: translate(
    "transactionMessages.transactionLinkPicker.reimbursementLoadFailed",
  ),
  retry: translate("transactionMessages.transactionLinkPicker.retry"),
} as const;
