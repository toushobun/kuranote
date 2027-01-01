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
  inputInvalid: "定期记账的内容不完整，请检查后再保存。",
  autoIncomplete: "自动记下要把金额和明细都填好。",
  autoUnavailable: "内容里有已删除的分类、账户或商家，请重新选择。",
  loadFailed: "定期记账读取失败，请稍后重试。",
  notFound: "找不到这条定期记账。",
  saveFailed: "保存失败，请稍后重试。",
  deleteFailed: "删除失败，请稍后重试。",
  forbidden: "没有权限修改这条定期记账。",
  occurrenceFailed: "操作失败，请稍后重试。",
} as const satisfies Record<keyof typeof recurringErrorCodes, string>;
