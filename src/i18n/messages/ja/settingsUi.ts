import type { LocaleMessages } from "../../localeMessagesType";

export const settingsUi = {
  Settings: {
    personal: "個人",
    manage: "管理",
    appSupport: "アプリ / サポート",
    helpFeedback: "ヘルプとフィードバック",
    about: "{appName} について",
  },
  useSuishoujiImport: {
    targetAmountColumn: "入金額",
  },
} as const satisfies LocaleMessages["settingsUi"];
