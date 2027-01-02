import type { LocaleMessages } from "../../localeMessagesType";

export const ledger = {
  page: {
    title: "Ledgers",
    backToSettings: "Back to settings",
    create: "Add ledger",
    loading: "Loading ledgers",
  },
  basicInfoField: {
    clearLedgerName: "Clear ledger name",
    colorLabel: "My color",
    currencyLabel: "Default currency",
    displayNameLabel: "My display name",
    ledgerNameLabel: "Ledger name",
  },
  featureSetting: {
    loadFailed: "Could not load feature settings. Please try again later.",
    loading: "Loading feature settings…",
    multiAccountPayment: {
      sectionTitle: "Multi-account payments",
      switchLabel: "Use multi-account payments",
    },
    retry: "Retry",
  },
  settingsPage: {
    saved: "Ledger settings saved.",
    saveFailed: "Could not save ledger settings",
    title: "Ledger settings",
    backToLedgers: "Back to ledgers",
    loading: "Loading ledger settings",
    current: "In use",
    summary: "{memberCount} members · {currency}",
    basicInfo: "Basics",
    ledgerName: "Ledger name",
    baseCurrency: "Default currency",
    features: "Recording features",
    specialStatus: "Item special status",
    multiAccountPayment: "Multi-account payments",
    members: "Members",
    cancel: "Cancel",
    save: "Save",
    enable: "Turn on",
    disable: "Turn off",
    featureConfirm: {
      transactionItemSpecialStatusEnabled: {
        enable: {
          title: "Turn on item special status?",
        },
        disable: {
          title: "Turn off item special status?",
        },
      },
      multiAccountPaymentEnabled: {
        enable: {
          title: "Turn on multi-account payments?",
        },
        disable: {
          title: "Turn off multi-account payments?",
        },
      },
    },
  },
} as const satisfies LocaleMessages["ledger"];
