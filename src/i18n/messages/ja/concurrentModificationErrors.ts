import type { LocaleMessages } from "../../localeMessagesType";

export const concurrentModificationErrors = {
  concurrentModificationErrorMessage:
    "データが他の操作で変更中です。しばらくしてからもう一度お試しください。",
} as const satisfies LocaleMessages["concurrentModificationErrors"];
