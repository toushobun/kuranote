import type { LocaleMessages } from "../../localeMessagesType";

export const exchangeRate = {
  convertedAccountBalances:
    "Includes foreign-currency accounts, converted at the latest rate",
  missingRecordRates: "{count} foreign-currency records have no exchange rate",
  missingAccountRates:
    "{count} foreign-currency accounts have no exchange rate",
} as const satisfies LocaleMessages["exchangeRate"];
