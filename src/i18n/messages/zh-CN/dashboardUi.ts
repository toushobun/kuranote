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
  DashboardRecurringReminders: {
    title: "待记账",
    manage: "定期记账",
    more: "还有 {count} 笔",
    pendingAmount: "待输入",
  },
  PeriodExpenseCard: {
    recordCount: "共 {recordCount} 笔记录",
  },
  Dashboard: {
    monthIncome: "本月收入",
    monthExpense: "本月支出",
    monthBalance: "本月结余",
    recurring: "定期记账",
    photoEntry: "拍照记账",
    comingSoon: "敬请期待",
    needsLedger: "需先创建账本",
  },
} as const;
