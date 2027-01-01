export const ledgerSetupErrors = {
  ledgerSetupError: {
    hasMembers: "该账本已有其他成员或邀请，无法放弃创建。",
    hasTransactions: "该账本已有交易数据，无法放弃创建。",
    regionMismatch: "生活地区已变更，请重新确认创建进度。",
    regionRequired: "请选择你主要生活的地区。",
    draftInvalid: "创建进度格式不正确，请重新操作。",
    draftTooLarge: "创建进度内容过多，请减少选择后重试。",
    inProgressExists: "你有一个账本还没创建完，请先继续创建。",
    notFound: "创建中的账本不存在或无法访问。",
    notInProgress: "该账本已完成创建。",
    payloadInvalid: "创建内容不正确，请返回检查后重试。",
    stepInvalid: "创建步骤不正确，请重新操作。",
    conflict:
      "账本草稿已在其他页面修改，请保留本页输入并重新打开最新进度后重试。",
    templateOutdated: "预设内容已更新，请重新确认。",
  },
  ledgerSetupLoadError: {
    defaultCategoriesLoadFailed: "默认分类加载失败，请稍后重试。",
    inviteMembersLoadFailed: "邀请成员加载失败，请稍后重试。",
    loadFailed: "创建中的账本加载失败，请稍后重试。",
  },
  ledgerSetupWriteError: {
    abandonFailed: "放弃创建失败，请稍后重试。",
    completeFailed: "账本创建完成失败，请稍后重试。",
    draftSaveFailed: "创建进度保存失败，请稍后重试。",
  },
} as const;
