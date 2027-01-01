export const currentLedgerErrors = {
  currentLedgerAccessErrorMessage: "账本不存在或当前用户无权访问。",
  currentLedgerError: {
    ledgerInvalid: "无法切换到该账本。请确认你仍是该账本成员。",
    updateFailed: "账本切换失败，请稍后重试。",
  },
  currentLedgerLoadError: {
    ledgerLoadFailed: "账本信息读取失败，请稍后重试。",
    memberCountLoadFailed: "账本成员数量加载失败，请稍后重试。",
    memberLoadFailed: "账本成员信息读取失败，请稍后重试。",
  },
  currentLedgerWriteError: {
    updateFailed: "当前账本切换失败，请稍后重试。",
  },
} as const;
