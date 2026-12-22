/** 收支方向的简称（统计页、分类管理页的「支出 | 收入」切换共用）。 */
export const transactionFlowLabels = {
  expense: "支出",
  income: "收入",
} as const;

export const transactionPageMessages = {
  title: "小票明细",
  backToTransactions: "返回明细页",
} as const;

/** 记账保存、删除成功后的提示（直接保存与后台上传共用）。 */
export const transactionSaveResultMessages = {
  created: {
    description: "这笔记账已经保存。",
    title: "记账成功",
  },
  deleted: {
    description: "这笔记账已经删除。",
    title: "删除成功",
  },
  updated: {
    description: "这条记录的修改已经保存。",
    title: "保存成功",
  },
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
