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
  loadFailed: "操作记录读取失败，请稍后重试。",
  notFound: "找不到这条操作记录。",
  undoDone: "这次操作已经撤回过了。",
  undoExpired: "超过 7 天，不能撤回。",
  undoFailed: "撤回失败，请稍后重试。",
  undoForbidden: "没有权限撤回这次操作。",
  undoUnavailable: "相关记录之后又被修改过，不能撤回。",
} as const;
