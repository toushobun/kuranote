import type { LocaleMessages } from "../../localeMessagesType";

export const transaction = {
  flowLabels: {
    expense: "Expense",
    income: "Income",
  },
  page: {
    title: "Receipt details",
    backToTransactions: "Back to records",
    backToStatistics: "Back to stats",
    filterLabel: "Filter",
    searchLabel: "Search",
  },
  setupHint: {
    addAccount: "Add account",
    transferMissingTwoAccounts: {
      title: "Two more accounts needed",
      description: "Transfers need at least two accounts",
    },
    transferMissingOneAccount: {
      title: "One more account needed",
      description: "Transfers need at least two accounts",
    },
  },
  bottomEditorDrawer: {
    done: "Done",
    close: "Close {title} editor",
  },
  batchDelete: {
    confirmTitle: "Delete {count} records?",
    deleted: "Deleted {count}",
    nothingDeleted: "No records were deleted",
    skipped: {
      accountArchived: "{count} not deleted because their account was deleted",
      forbidden: "{count} not deleted because someone else recorded them",
      linked:
        "{count} not deleted because they have refund or reimbursement links",
    },
    unit: "records",
  },
  saveResult: {
    created: {
      title: "Recorded",
    },
    deleted: {
      title: "Deleted",
    },
    updated: {
      title: "Saved",
    },
  },
} as const satisfies LocaleMessages["transaction"];
