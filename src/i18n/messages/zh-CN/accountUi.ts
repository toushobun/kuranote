export const accountUi = {
  AccountSummaryCard: {
    totalBalance: "账户总余额",
    showBalance: "显示余额",
    hideBalance: "隐藏余额",
    accountCountLabel: "账户数量",
    accountCount: "{count} 个",
    holderLabel: "持有人",
    holderCount: "{holderCount} 位",
  },
  Accounts: {
    emptyFilteredDescription: "请切换其他账户类型。",
    emptyDescription: "当前账本还没有可查看的账户。",
    emptyFilteredTitle: "该类型下还没有账户",
    deletedDescription: "账户已删除，历史记录不会被删除。",
    deletedTitle: "删除成功",
    createdTitle: "新增成功",
    savedTitle: "保存成功",
  },
  ArchiveAccountButton: {
    confirmDescription: "删除后该账户将从账户列表中隐藏，历史记录不会被删除。",
    button: "删除账户",
    confirmTitle: "删除账户？",
  },
  AccountList: {
    emptyDescription: "请先新增一个账户。",
    emptyTitle: "还没有账户",
  },
  AccountCard: {
    noHolder: "未设置持有人",
    inUse: "使用中",
    disabled: "已停用",
  },
} as const;
