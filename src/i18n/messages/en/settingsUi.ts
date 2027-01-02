import type { LocaleMessages } from "../../localeMessagesType";

export const settingsUi = {
  Settings: {
    personal: "Personal",
    manage: "Manage",
    appSupport: "App / Support",
    helpFeedback: "Help & feedback",
    about: "About {appName}",
  },
  useSuishoujiImport: {
    targetAmountColumn: "Received amount",
  },
} as const satisfies LocaleMessages["settingsUi"];
