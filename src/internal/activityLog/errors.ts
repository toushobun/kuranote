import { translate } from "i18n/translate";

export const activityLogErrorCodes = {
  loadFailed: "activity_log_load_failed",
  notFound: "activity_not_found",
  undoDone: "activity_undo_done",
  undoExpired: "activity_undo_expired",
  undoFailed: "activity_undo_failed",
  undoForbidden: "ledger_forbidden",
  undoUnavailable: "activity_undo_unavailable",
} as const;

export type ActivityLogErrorCode =
  (typeof activityLogErrorCodes)[keyof typeof activityLogErrorCodes];

export const activityLogErrorMessages = {
  loadFailed: translate("activityLogErrors.activityLogError.loadFailed"),
  notFound: translate("activityLogErrors.activityLogError.notFound"),
  undoDone: translate("activityLogErrors.activityLogError.undoDone"),
  undoExpired: translate("activityLogErrors.activityLogError.undoExpired"),
  undoFailed: translate("activityLogErrors.activityLogError.undoFailed"),
  undoForbidden: translate("activityLogErrors.activityLogError.undoForbidden"),
  undoUnavailable: translate(
    "activityLogErrors.activityLogError.undoUnavailable",
  ),
} as const;
