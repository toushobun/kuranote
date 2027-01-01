export const transactionUi = {
  TransactionSearch: {
    loading: "搜索结果加载中",
    searching: "搜索中...",
    loadFailed: "搜索读取失败",
    retry: "重新读取",
    cancel: "取消",
    clearLabel: "清除搜索词",
    guideTitle: "可搜商家、备注、金额、成员",
    inputLabel: "搜索关键词",
    placeholder: "商家、备注、金额、成员",
    resultCount: "共 {count} 条结果",
    searchingLabel: "搜索中",
  },
  TransactionMonthList: {
    itemsLoadFailed: "分组内流水读取失败。",
    groupsLoadFailed: "更多分组读取失败。",
    empty: "还没有记账记录。",
    transactionCount: "{transactionCount} 条",
    balance: "结余",
    income: "收入",
    expense: "支出",
    groupEmpty: "这个分组下还没有流水。",
    retry: "重试",
  },
  TransactionAmountKeypad: {
    clear: "清空",
    plus: "加",
    minus: "减",
    backspace: "退格",
    confirm: "确认",
    keypad: "金额计算器",
    display: "计算器显示金额",
  },
  TransactionGroupList: {
    incomeExpenseTotal:
      "收入 {currencySymbol}{income} / 支出 {currencySymbol}{expense} / 合计 {total}",
    expense: "支出 {currencySymbol}{amount}",
    income: "收入 {currencySymbol}{amount}",
    total: "合计 {amount}",
  },
  TimePickerColumns: {
    hour: "选择 {option} 时",
    minute: "选择 {option} 分",
    second: "选择 {option} 秒",
  },
  TransactionFormPage: {
    title: "新增记账",
    forbiddenTitle: "无法新增记账",
    forbiddenDescription: "当前账本角色没有新增记账的权限。",
    backToTransactions: "返回明细",
  },
  EditTransactionShell: {
    deleteLinkedDescription: "关联的退款 / 报销也会解除，删除后不能恢复。",
    deleteDescription: "删除后不能恢复。",
    deleteTitle: "删除记账？",
    saveFailed: "保存失败",
  },
  Transactions: {
    retry: "重新读取",
    loadFailed: "明细读取失败",
  },
  TransactionStepFlowSkeleton: {
    loading: "页面数据加载中",
  },
  TransactionPageTopBar: {
    close: "关闭",
  },
  EditTransactionSkeleton: {
    loading: "页面数据加载中",
  },
  TransactionPendingReimbursementCheckbox: {
    label: "待报销",
  },
  TransactionRow: {
    accountTransfer: "账户周转",
  },
} as const;
