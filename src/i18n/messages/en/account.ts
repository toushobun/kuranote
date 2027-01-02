import type { LocaleMessages } from "../../localeMessagesType";

export const account = {
  page: {
    title: "Accounts",
    backToSettings: "Back to settings",
    allTypes: "All",
    create: "Add account",
    loading: "Loading accounts",
  },
  form: {
    back: "Back",
    backToAccounts: "Back to accounts",
    createTitle: "Add account",
    createErrorTitle: "Could not add account",
    loading: "Loading new account page",
    editTitle: "Edit account",
    editErrorTitle: "Could not save account",
    editLoading: "Loading account",
    archive: "Delete",
    basicSection: "Basics",
    nameLabel: "Account name",
    namePlaceholder: "e.g. Wallet cash",
    typeLabel: "Account type",
    amountSection: "Amount",
    currencyLabel: "Currency",
    initialBalanceLabel: "Opening balance",
    initialBalanceHelper: "Enter credit card debt as a negative number",
    currentBalanceLabel: "Current balance",
    currentBalanceHelper:
      "Changing it records a balance adjustment automatically; you can add a note",
    holderSection: "Holder",
    noHolderOptions: "This ledger has no holders to choose from.",
    preservedHolderLabel: "{name} (inactive)",
    preservedHolderHelper: "Choosing a new holder replaces the current one",
    cancel: "Cancel",
    save: "Save account",
    saveChanges: "Save changes",
  },
  icon: {
    websiteLabel: "Website (optional)",
  },
} as const satisfies LocaleMessages["account"];
