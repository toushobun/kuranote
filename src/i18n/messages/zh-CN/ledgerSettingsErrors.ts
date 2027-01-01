export const ledgerSettingsErrors = {
  ledgerSettingsError: {
    deleteForbidden: "只有账本所有者可以删除此账本。",
    deleteNotCompleted: "创建中的账本请使用放弃创建。",
    deleteNameMismatch: "输入的账本名不一致，请重新确认。",
    deleteFailed: "账本删除失败，请稍后重试。",
    deleteImpactFailed: "删除影响读取失败，请稍后重试。",
    currencyInvalid: "默认货币必须是 3 位大写字母，例如 JPY。",
    displayNameRequired: "请输入当前账本昵称。",
    displayNameTooLong: "当前账本昵称不能超过 100 个字符。",
    ledgerInvalid: "账本指定不正确。",
    memberInvalid: "成员指定不正确。",
    multiAccountPaymentHasRecords:
      "账本内仍有使用多个账户的记录，请先把这些记录改为单个账户后再关闭该功能。",
    permissionDenied: "你没有权限修改该账本或成员设置。",
    roleInvalid: "成员权限指定不正确。",
    specialStatusHasActiveItems:
      "账本内仍有退款/报销关联或处于报销流程的明细，请先处理完成后再关闭该功能。",
    updateFailed: "账本设置保存失败。请确认内容后稍后重试。",
  },
  ledgerSettingsLoadError: {
    ledgerLoadFailed: "账本信息读取失败，请稍后重试。",
    memberDisplaySettingsLoadFailed: "账本成员显示设置加载失败，请稍后重试。",
    memberProfilesLoadFailed: "账本成员资料加载失败，请稍后重试。",
    memberRoleInvalid: "账本成员资料格式异常，请稍后重试。",
    memberRoleLoadFailed: "账本成员权限读取失败，请稍后重试。",
    membersLoadFailed: "账本成员加载失败，请稍后重试。",
  },
  ledgerSettingsWriteError: {
    baseSettingsUpdateFailed: "账本设置保存失败，请稍后重试。",
    memberSettingsUpdateFailed: "账本成员设置保存失败，请稍后重试。",
  },
} as const;
