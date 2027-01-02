import type { LocaleMessages } from "../../localeMessagesType";

export const exchangeRateErrors = {
  exchangeRateError: {
    invalidResponse: "Invalid exchange rate data",
    providerFailed: "Could not get reference exchange rates",
    readFailed: "Could not load exchange rates",
    writeFailed: "Could not save exchange rates",
  },
} as const satisfies LocaleMessages["exchangeRateErrors"];
