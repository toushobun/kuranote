import type { LocaleMessages } from "../../localeMessagesType";

export const registerUi = {
  Register: {
    subtitle: "Create an account to start keeping records",
    hasAccount: "Already have an account?",
    login: "Log in",
  },
} as const satisfies LocaleMessages["registerUi"];
