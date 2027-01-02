import type { LocaleMessages } from "../../localeMessagesType";

export const statisticsErrors = {
  statisticsError: {
    categoriesLoadFailed:
      "Could not load statistics categories. Please try again later.",
    dashboardAccountsLoadFailed:
      "Could not load the account summary. Please try again later.",
    ledgerInvalid:
      "This ledger does not exist, was deleted, or you cannot access it.",
    ledgerLoadFailed: "Could not load ledger info. Please try again later.",
    monthlyLoadFailed: "Could not load statistics. Please try again later.",
    relatedDataLoadFailed:
      "Could not load related statistics data. Please try again later.",
  },
} as const satisfies LocaleMessages["statisticsErrors"];
