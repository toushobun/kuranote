import type { LocaleMessages } from "../../localeMessagesType";

export const transactionMessages = {
  transactionFormValidation: {
    accountRequired: "Choose an account.",
    amountInvalid: "Enter a valid amount.",
    categoryRequired: "Choose a subcategory.",
  },
  transactionAmount: {
    netAmount: "Net",
    originalAmount: "Original",
  },
  transactionCategorySummary: {
    more: "and more",
  },
  transactionSharedPayment: {
    groupSummary: "{count} multi-account records · total {recordTotal}",
    multipleAccounts: "{firstAccountName} and {accountCount} accounts",
    recordTotal: "Multi-account · total {recordTotal}",
  },
  transactionEditRestriction: {
    archivedAccount:
      "An account used by this transaction was deleted. Restore it before editing.",
    linked:
      "This transaction is linked to a reimbursement or refund and cannot be edited.",
    pageTitle: "Record details",
    permission: "Another member created this record, so you can only view it.",
    title: "This transaction cannot be edited",
  },
  transactionListPageError: {
    initialLoadFailed: "Could not load records. Please reload later.",
  },
  transactionSearchPageError: {
    initialLoadFailed: "Could not load search results. Please reload later.",
  },
  transactionPaymentFields: {
    reconciliation:
      "{balanced, select, true {✓ } other {}}{income, select, true {Received} other {Paid}} total {paymentTotal} {balanced, select, true {=} other {/}} items total {itemTotal}",
    addPayment:
      "{income, select, true {Add receiving account} other {Add paying account}}",
    categoryTypeRestricted:
      "With multiple accounts, income and expense can't be mixed.",
    difference: "Difference {difference}",
    removePayment:
      "Remove {income, select, true {receiving} other {paying}} account {index}",
  },
  transactionLinkPicker: {
    loading: "Loading link candidates…",
    refundLoadFailed: "Could not load expense items. Please try again later.",
    reimbursementLoadFailed:
      "Could not load expenses to reimburse. Please try again later.",
    retry: "Retry",
  },
} as const satisfies LocaleMessages["transactionMessages"];
