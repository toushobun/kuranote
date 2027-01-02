import type { LocaleMessages } from "../../localeMessagesType";

export const registerUi = {
  Register: {
    subtitle: "アカウントを作成して記録を始めましょう",
    hasAccount: "アカウントをお持ちの方",
    login: "ログイン",
  },
} as const satisfies LocaleMessages["registerUi"];
