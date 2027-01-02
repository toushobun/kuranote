import type { LocaleMessages } from "../../localeMessagesType";

export const concurrentModificationErrors = {
  concurrentModificationErrorMessage:
    "This data is being changed by another operation. Please try again shortly.",
} as const satisfies LocaleMessages["concurrentModificationErrors"];
