import { translatedMessages } from "i18n/translatedMessages";

export const recurringErrorCodes = {
  inputInvalid: "recurring_input_invalid",
  autoIncomplete: "recurring_auto_incomplete",
  autoUnavailable: "recurring_auto_unavailable",
  loadFailed: "recurring_load_failed",
  notFound: "recurring_not_found",
  saveFailed: "recurring_save_failed",
  deleteFailed: "recurring_delete_failed",
  forbidden: "recurring_forbidden",
  occurrenceFailed: "recurring_occurrence_failed",
} as const;

export type RecurringErrorCode =
  (typeof recurringErrorCodes)[keyof typeof recurringErrorCodes];

export const recurringErrorMessages = translatedMessages({
  inputInvalid: "recurringErrors.recurringError.inputInvalid",
  autoIncomplete: "recurringErrors.recurringError.autoIncomplete",
  autoUnavailable: "recurringErrors.recurringError.autoUnavailable",
  loadFailed: "recurringErrors.recurringError.loadFailed",
  notFound: "recurringErrors.recurringError.notFound",
  saveFailed: "recurringErrors.recurringError.saveFailed",
  deleteFailed: "recurringErrors.recurringError.deleteFailed",
  forbidden: "recurringErrors.recurringError.forbidden",
  occurrenceFailed: "recurringErrors.recurringError.occurrenceFailed",
}) satisfies Record<keyof typeof recurringErrorCodes, string>;
