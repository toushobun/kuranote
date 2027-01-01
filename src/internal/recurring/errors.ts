import { translate } from "i18n/translate";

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

export const recurringErrorMessages = {
  inputInvalid: translate("recurringErrors.recurringError.inputInvalid"),
  autoIncomplete: translate("recurringErrors.recurringError.autoIncomplete"),
  autoUnavailable: translate("recurringErrors.recurringError.autoUnavailable"),
  loadFailed: translate("recurringErrors.recurringError.loadFailed"),
  notFound: translate("recurringErrors.recurringError.notFound"),
  saveFailed: translate("recurringErrors.recurringError.saveFailed"),
  deleteFailed: translate("recurringErrors.recurringError.deleteFailed"),
  forbidden: translate("recurringErrors.recurringError.forbidden"),
  occurrenceFailed: translate(
    "recurringErrors.recurringError.occurrenceFailed",
  ),
} as const satisfies Record<keyof typeof recurringErrorCodes, string>;
