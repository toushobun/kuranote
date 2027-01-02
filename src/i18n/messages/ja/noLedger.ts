import type { LocaleMessages } from "../../localeMessagesType";

export const noLedger = {
  title: "家計簿がまだありません",
  notCreated: "未作成",
  transactionSearchTitle: "記録を検索",
} as const satisfies LocaleMessages["noLedger"];
