import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerAccessErrors = {
  ledgerAccessError: {
    ledgerInaccessible:
      "家計簿が存在しないか、削除済み、またはアクセスできません。",
  },
} as const satisfies LocaleMessages["ledgerAccessErrors"];
