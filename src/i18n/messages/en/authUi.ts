import type { LocaleMessages } from "../../localeMessagesType";

export const authUi = {
  LoginForm: {
    email: "Email",
    password: "Password",
    submit: "Log in",
  },
  GoogleAuthSection: {
    continueWithGoogle: "Continue with Google",
    divider: "or",
  },
} as const satisfies LocaleMessages["authUi"];
