import type { LocaleMessages } from "../../localeMessagesType";

export const authUi = {
  LoginForm: {
    email: "メールアドレス",
    password: "パスワード",
    submit: "ログイン",
  },
  GoogleAuthSection: {
    continueWithGoogle: "Google アカウントで続ける",
    divider: "または",
  },
} as const satisfies LocaleMessages["authUi"];
