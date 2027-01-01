export const dashboardUi = {
  DashboardRecentTransactions: {
    empty: "还没有记账记录。",
    title: "近期记录",
    viewAll: "查看全部",
    noLedgerTitle: "需先创建账本",
    noLedgerDescription: "创建账本后，你的近期记录会显示在这里",
  },
  DashboardMonthSummaryCard: {
    title: "账户余额",
    noLedgerBadge: "等待创建账本",
    empty: "还没有账户余额数据。",
    noLedgerDescription: "还没有账本，暂时无法显示账户余额",
    createLedger: "创建第一个账本",
  },
  PeriodExpenseCard: {
    recordCount: "共 {recordCount} 笔记录",
  },
} as const;
