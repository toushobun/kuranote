import type { LocaleMessages } from "../../localeMessagesType";

export const transactionTypes = {
  transactionTypeOptions: {
    expense: {
      label: "Expense",
    },
    income: {
      label: "Income",
    },
  },
} as const satisfies LocaleMessages["transactionTypes"];
