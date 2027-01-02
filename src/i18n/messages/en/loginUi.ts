import type { LocaleMessages } from "../../localeMessagesType";

export const loginUi = {
  Login: {
    subtitle: "Log in to start keeping records",
    noAccount: "Don't have an account?",
    register: "Sign up",
  },
} as const satisfies LocaleMessages["loginUi"];
