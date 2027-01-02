import type { LocaleMessages } from "../../localeMessagesType";

export const transactionTypes = {
  transactionTypeOptions: {
    expense: {
      label: "支出",
    },
    income: {
      label: "収入",
    },
  },
} as const satisfies LocaleMessages["transactionTypes"];
