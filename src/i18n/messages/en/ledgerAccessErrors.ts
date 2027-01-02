import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerAccessErrors = {
  ledgerAccessError: {
    ledgerInaccessible:
      "This ledger does not exist, was deleted, or you cannot access it.",
  },
} as const satisfies LocaleMessages["ledgerAccessErrors"];
