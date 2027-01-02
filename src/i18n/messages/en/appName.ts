import type { LocaleMessages } from "../../localeMessagesType";

export const appName = {
  appName: "KuraNote",
  appDescription: "{appName}: a family life journal",
} as const satisfies LocaleMessages["appName"];
