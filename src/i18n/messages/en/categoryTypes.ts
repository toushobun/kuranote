import type { LocaleMessages } from "../../localeMessagesType";

export const categoryTypes = {
  categoryTypeOptions: {
    expense: {
      label: "Expense",
    },
    income: {
      label: "Income",
    },
  },
} as const satisfies LocaleMessages["categoryTypes"];
