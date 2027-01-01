import { translate } from "i18n/translate";

export const exchangeRateErrorCodes = {
  invalidResponse: "exchange_rate_invalid_response",
  providerFailed: "exchange_rate_provider_failed",
  readFailed: "exchange_rate_read_failed",
  writeFailed: "exchange_rate_write_failed",
} as const;

export type ExchangeRateErrorCode =
  (typeof exchangeRateErrorCodes)[keyof typeof exchangeRateErrorCodes];

export const exchangeRateErrorMessages = {
  [exchangeRateErrorCodes.invalidResponse]: translate(
    "exchangeRateErrors.exchangeRateError.invalidResponse",
  ),
  [exchangeRateErrorCodes.providerFailed]: translate(
    "exchangeRateErrors.exchangeRateError.providerFailed",
  ),
  [exchangeRateErrorCodes.readFailed]: translate(
    "exchangeRateErrors.exchangeRateError.readFailed",
  ),
  [exchangeRateErrorCodes.writeFailed]: translate(
    "exchangeRateErrors.exchangeRateError.writeFailed",
  ),
} as const satisfies Record<ExchangeRateErrorCode, string>;
