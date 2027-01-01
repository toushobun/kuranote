export const transaction = {
  /** 收支方向的简称（统计页、分类管理页的「支出 | 收入」切换共用）。 */
  flowLabels: {
    expense: "支出",
    income: "收入",
  },
  page: {
    title: "小票明细",
    backToTransactions: "返回明细页",
    backToStatistics: "返回统计",
    filterLabel: "筛选",
    searchLabel: "搜索",
  },
  setupHint: {
    addAccount: "添加账户",
    transferMissingTwoAccounts: {
      title: "还差两个账户",
      description: "转账需要至少两个账户",
    },
    transferMissingOneAccount: {
      title: "还差一个账户",
      description: "转账需要至少两个账户",
    },
  },
  bottomEditorDrawer: {
    done: "完成",
    close: "关闭{title}编辑",
  },
  /** 明细多选后批量删除（#1327）。 */
  batchDelete: {
    confirmTitle: "删除 {count} 笔记录？",
    deleted: "已删除 {count} 笔",
    nothingDeleted: "没有删除任何记录",
    skipped: {
      accountArchived: "{count} 笔的账户已删除，没有删除",
      forbidden: "{count} 笔是别人记的，没有删除",
      linked: "{count} 笔有退款或报销关联，没有删除",
    },
    unit: "笔",
  },
  /** 记账保存、删除成功后的提示（直接保存与后台上传共用）。 */
  saveResult: {
    created: {
      title: "记账成功",
    },
    deleted: {
      title: "删除成功",
    },
    updated: {
      title: "保存成功",
    },
  },
} as const;
