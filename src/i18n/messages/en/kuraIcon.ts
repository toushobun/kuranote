import type { LocaleMessages } from "../../localeMessagesType";

export const kuraIcon = {
  kuraIconRegistry: {
    account: {
      label: "Account",
    },
    category: {
      label: "Category",
    },
    home: {
      label: "Home",
    },
    merchant: {
      label: "Merchant",
    },
    profile: {
      label: "Me",
    },
    quickRecord: {
      label: "Record",
    },
    settings: {
      label: "Settings",
    },
    statistics: {
      label: "Stats",
    },
    transactions: {
      label: "Records",
    },
  },
} as const satisfies LocaleMessages["kuraIcon"];
