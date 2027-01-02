import type { LocaleMessages } from "../../localeMessagesType";

export const navigation = {
  dashboard: "ホーム",
  transactions: "明細",
  statistics: "統計",
  settings: "マイページ",
} as const satisfies LocaleMessages["navigation"];
