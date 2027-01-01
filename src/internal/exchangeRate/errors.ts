import { translatedMessages } from "i18n/translatedMessages";

export const exchangeRateErrorCodes = {
  invalidResponse: "exchange_rate_invalid_response",
  providerFailed: "exchange_rate_provider_failed",
  readFailed: "exchange_rate_read_failed",
  writeFailed: "exchange_rate_write_failed",
} as const;

export type ExchangeRateErrorCode =
  (typeof exchangeRateErrorCodes)[keyof typeof exchangeRateErrorCodes];

export const exchangeRateErrorMessages = translatedMessages({
  [exchangeRateErrorCodes.invalidResponse]:
    "exchangeRateErrors.exchangeRateError.invalidResponse",
  [exchangeRateErrorCodes.providerFailed]:
    "exchangeRateErrors.exchangeRateError.providerFailed",
  [exchangeRateErrorCodes.readFailed]:
    "exchangeRateErrors.exchangeRateError.readFailed",
  [exchangeRateErrorCodes.writeFailed]:
    "exchangeRateErrors.exchangeRateError.writeFailed",
}) satisfies Record<ExchangeRateErrorCode, string>;
