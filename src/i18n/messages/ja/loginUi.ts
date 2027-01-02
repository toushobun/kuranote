import type { LocaleMessages } from "../../localeMessagesType";

export const loginUi = {
  Login: {
    subtitle: "ログインして記録を始めましょう",
    noAccount: "アカウントをお持ちでない方",
    register: "新規登録",
  },
} as const satisfies LocaleMessages["loginUi"];
