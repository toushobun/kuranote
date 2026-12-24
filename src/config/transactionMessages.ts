/** 收支方向的简称（统计页、分类管理页的「支出 | 收入」切换共用）。 */
export const transactionFlowLabels = {
  expense: "支出",
  income: "收入",
} as const;

export const transactionPageMessages = {
  title: "小票明细",
  backToTransactions: "返回明细页",
  backToStatistics: "返回统计",
  filterLabel: "筛选",
  searchLabel: "搜索",
} as const;

/** 记账保存、删除成功后的提示（直接保存与后台上传共用）。 */
export const transactionSaveResultMessages = {
  created: { title: "记账成功" },
  deleted: { title: "删除成功" },
  updated: { title: "保存成功" },
} as const;

export const transactionSetupHintMessages = {
  addAccount: "添加账户",
  transferMissingTwoAccounts: {
    title: "还差两个账户",
    description: "转账需要至少两个账户",
  },
  transferMissingOneAccount: {
    title: "还差一个账户",
    description: "转账需要至少两个账户",
  },
} as const;

export const transactionBottomEditorDrawerMessages = {
  done: "完成",
  close: (title: string) => `关闭${title}编辑`,
} as const;

/** 明细多选后批量删除（#1327）。 */
export const transactionBatchDeleteMessages = {
  confirmTitle: (count: number) => `删除 ${count} 笔记录？`,
  deleted: (count: number) => `已删除 ${count} 笔`,
  nothingDeleted: "没有删除任何记录",
  skipped: {
    accountArchived: (count: number) => `${count} 笔的账户已归档，没有删除`,
    forbidden: (count: number) => `${count} 笔是别人记的，没有删除`,
    linked: (count: number) => `${count} 笔有退款或报销关联，没有删除`,
    notFound: (count: number) => `${count} 笔已经被删除`,
  },
  unit: "笔",
} as const;
