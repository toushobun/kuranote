import { translatedMessages } from "i18n/translatedMessages";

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

export const activityLogErrorMessages = translatedMessages({
  loadFailed: "activityLogErrors.activityLogError.loadFailed",
  notFound: "activityLogErrors.activityLogError.notFound",
  undoDone: "activityLogErrors.activityLogError.undoDone",
  undoExpired: "activityLogErrors.activityLogError.undoExpired",
  undoFailed: "activityLogErrors.activityLogError.undoFailed",
  undoForbidden: "activityLogErrors.activityLogError.undoForbidden",
  undoUnavailable: "activityLogErrors.activityLogError.undoUnavailable",
});
