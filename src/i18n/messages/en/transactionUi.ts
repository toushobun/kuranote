import type { LocaleMessages } from "../../localeMessagesType";

export const transactionUi = {
  TransactionSearch: {
    loading: "Loading search results",
    searching: "Searching...",
    loadFailed: "Could not load search results",
    retry: "Reload",
    cancel: "Cancel",
    clearLabel: "Clear search",
    guideTitle: "Search by merchant, note, amount, or member",
    inputLabel: "Search keywords",
    placeholder: "Merchant, note, amount, member",
    resultCount: "{count} results",
    searchingLabel: "Searching",
  },
  TransactionMonthList: {
    itemsLoadFailed: "Could not load records in this group.",
    groupsLoadFailed: "Could not load more groups.",
    empty: "No records yet.",
    transactionCount: "{transactionCount}",
    balance: "Net",
    income: "Income",
    expense: "Expense",
    groupEmpty: "No records in this group yet.",
    retry: "Retry",
  },
  TransactionAmountKeypad: {
    clear: "Clear",
    plus: "Plus",
    minus: "Minus",
    backspace: "Backspace",
    confirm: "OK",
    keypad: "Amount calculator",
    display: "Calculator display",
  },
  TransactionGroupList: {
    incomeExpenseTotal:
      "Income {currencySymbol}{income} / Expense {currencySymbol}{expense} / Total {total}",
    expense: "Expense {currencySymbol}{amount}",
    income: "Income {currencySymbol}{amount}",
    total: "Total {amount}",
  },
  TimePickerColumns: {
    hour: "Choose hour {option}",
    minute: "Choose minute {option}",
    second: "Choose second {option}",
  },
  TransactionFormPage: {
    title: "New record",
    forbiddenTitle: "Can't add records",
    forbiddenDescription:
      "Your role in this ledger doesn't allow adding records.",
    backToTransactions: "Back to records",
  },
  EditTransactionShell: {
    deleteLinkedDescription:
      "Linked refunds/reimbursements will also be unlinked. This cannot be undone.",
    deleteDescription: "This cannot be undone.",
    deleteTitle: "Delete this record?",
    saveFailed: "Could not save",
  },
  Transactions: {
    retry: "Reload",
    loadFailed: "Could not load records",
  },
  TransactionStepFlowSkeleton: {
    loading: "Loading",
  },
  TransactionPageTopBar: {
    close: "Close",
  },
  EditTransactionSkeleton: {
    loading: "Loading",
  },
  TransactionPendingReimbursementCheckbox: {
    label: "Awaiting reimbursement",
  },
  TransactionRow: {
    accountTransfer: "Between accounts",
  },
  transactionFilterUtils: {
    account: "By account",
    category: "By subcategory",
    day: "By day",
    holder: "By holder",
    member: "By {memberFilterLabel}",
    merchant: "By merchant",
    month: "By month",
    parentCategory: "By main category",
    quarter: "By quarter",
    week: "By week",
    year: "By year",
    specialStatus: "By special status",
  },
  transactionFilterDates: {
    rangeStart: "Start",
    rangeEnd: "End",
  },
} as const satisfies LocaleMessages["transactionUi"];
