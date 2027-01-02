import type { LocaleMessages } from "../../localeMessagesType";

export const accountType = {
  accountTypeOptions: {
    cash: {
      label: "Cash",
    },
    bank: {
      label: "Bank account",
    },
    credit_card: {
      label: "Credit card",
    },
    e_money: {
      label: "E-wallet",
    },
    other: {
      label: "Other",
    },
  },
} as const satisfies LocaleMessages["accountType"];
