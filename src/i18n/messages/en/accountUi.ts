import type { LocaleMessages } from "../../localeMessagesType";

export const accountUi = {
  AccountSummaryCard: {
    totalBalance: "Total balance",
    showBalance: "Show balance",
    hideBalance: "Hide balance",
    accountCountLabel: "Accounts",
    accountCount: "{count}",
    holderLabel: "Holders",
    holderCount: "{holderCount}",
  },
  Accounts: {
    emptyFilteredDescription: "Switch to another account type.",
    emptyDescription: "This ledger has no accounts to show yet.",
    emptyFilteredTitle: "No accounts of this type yet",
    deletedDescription: "The account was deleted. Past records are kept.",
    deletedTitle: "Deleted",
    createdTitle: "Added",
    savedTitle: "Saved",
  },
  ArchiveAccountButton: {
    confirmDescription:
      "After deletion the account is hidden from the account list. Past records are kept.",
    button: "Delete account",
    confirmTitle: "Delete this account?",
  },
  AccountList: {
    emptyDescription: "Add an account first.",
    emptyTitle: "No accounts yet",
  },
  AccountCard: {
    noHolder: "No holder",
    inUse: "In use",
    disabled: "Disabled",
  },
} as const satisfies LocaleMessages["accountUi"];
