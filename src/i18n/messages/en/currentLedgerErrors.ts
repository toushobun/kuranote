import type { LocaleMessages } from "../../localeMessagesType";

export const currentLedgerErrors = {
  currentLedgerAccessErrorMessage:
    "This ledger does not exist or you do not have access.",
  currentLedgerError: {
    ledgerInvalid:
      "Cannot switch to this ledger. Check that you are still a member.",
    updateFailed: "Could not switch ledgers. Please try again later.",
  },
  currentLedgerLoadError: {
    ledgerLoadFailed: "Could not load ledger info. Please try again later.",
    memberCountLoadFailed:
      "Could not load the member count. Please try again later.",
    memberLoadFailed: "Could not load member info. Please try again later.",
  },
  currentLedgerWriteError: {
    updateFailed: "Could not switch ledgers. Please try again later.",
  },
} as const satisfies LocaleMessages["currentLedgerErrors"];
