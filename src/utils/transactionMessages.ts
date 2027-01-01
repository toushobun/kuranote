import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

export const transactionFormValidationMessages = translatedMessages({
  accountRequired:
    "transactionMessages.transactionFormValidation.accountRequired",
  amountInvalid: "transactionMessages.transactionFormValidation.amountInvalid",
  categoryRequired:
    "transactionMessages.transactionFormValidation.categoryRequired",
});

export const transactionAmountMessages = translatedMessages({
  netAmount: "transactionMessages.transactionAmount.netAmount",
  originalAmount: "transactionMessages.transactionAmount.originalAmount",
});

export const transactionCategorySummaryMessages = {
  get more() {
    return translate("transactionMessages.transactionCategorySummary.more");
  },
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
export const transactionEditRestrictionMessages = translatedMessages({
  archivedAccount:
    "transactionMessages.transactionEditRestriction.archivedAccount",
  linked: "transactionMessages.transactionEditRestriction.linked",
  pageTitle: "transactionMessages.transactionEditRestriction.pageTitle",
  permission: "transactionMessages.transactionEditRestriction.permission",
  title: "transactionMessages.transactionEditRestriction.title",
});

export const transactionListPageErrorMessages = translatedMessages({
  initialLoadFailed:
    "transactionMessages.transactionListPageError.initialLoadFailed",
});

export const transactionSearchPageErrorMessages = translatedMessages({
  initialLoadFailed:
    "transactionMessages.transactionSearchPageError.initialLoadFailed",
});

// 多账户付款（#834 / #915）。金额参数为已格式化的「币种符号 + 金额」。
export const transactionPaymentFieldsMessages = {
  addPayment: (income: boolean) =>
    translate("transactionMessages.transactionPaymentFields.addPayment", {
      income: String(income),
    }),
  get categoryTypeRestricted() {
    return translate(
      "transactionMessages.transactionPaymentFields.categoryTypeRestricted",
    );
  },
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

export const transactionLinkPickerMessages = translatedMessages({
  loading: "transactionMessages.transactionLinkPicker.loading",
  refundLoadFailed:
    "transactionMessages.transactionLinkPicker.refundLoadFailed",
  reimbursementLoadFailed:
    "transactionMessages.transactionLinkPicker.reimbursementLoadFailed",
  retry: "transactionMessages.transactionLinkPicker.retry",
});
