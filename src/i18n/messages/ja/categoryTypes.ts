import type { LocaleMessages } from "../../localeMessagesType";

export const categoryTypes = {
  categoryTypeOptions: {
    expense: {
      label: "支出",
    },
    income: {
      label: "収入",
    },
  },
} as const satisfies LocaleMessages["categoryTypes"];
