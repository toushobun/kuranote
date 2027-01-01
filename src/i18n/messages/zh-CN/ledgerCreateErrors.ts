export const ledgerCreateErrors = {
  ledgerCreateError: {
    authRequired: "登录状态已失效，请重新登录。",
    createFailed: "账本创建失败。请确认内容后稍后重试。",
    currencyInvalid: "默认货币指定不正确。",
    displayColorInvalid: "个性色指定不正确。",
    displayNameRequired: "请输入我的显示名。",
    displayNameTooLong: "我的显示名不能超过 100 个字符。",
    nameRequired: "请输入账本名称。",
    nameTooLong: "账本名称不能超过 100 个字符。",
    userInactive: "当前账号不可用，请联系管理员。",
  },
  ledgerCreateLoadError: {
    userProfileLoadFailed: "用户资料加载失败，请稍后重试。",
  },
  ledgerCreateWriteError: {
    createFailed: "账本创建失败，请稍后重试。",
  },
} as const;
