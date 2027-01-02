import type { LocaleMessages } from "../../localeMessagesType";

export const navigation = {
  dashboard: "Home",
  transactions: "Records",
  statistics: "Stats",
  settings: "Me",
} as const satisfies LocaleMessages["navigation"];
