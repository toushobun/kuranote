import type { LocaleMessages } from "../../localeMessagesType";

export const dashboardUi = {
  DashboardRecentTransactions: {
    empty: "まだ記録がありません。",
    title: "最近の記録",
    viewAll: "すべて見る",
    noLedgerTitle: "先に家計簿を作成してください",
    noLedgerDescription: "家計簿を作成すると、最近の記録がここに表示されます",
  },
  DashboardMonthSummaryCard: {
    title: "口座残高",
    noLedgerBadge: "家計簿の作成待ち",
    empty: "口座残高のデータがまだありません。",
    noLedgerDescription: "家計簿がないため、口座残高を表示できません",
    createLedger: "最初の家計簿を作成",
  },
  DashboardRecurringReminders: {
    title: "記録待ち",
    manage: "定期記録",
    more: "ほか {count} 件",
    pendingAmount: "未入力",
  },
  PeriodExpenseCard: {
    recordCount: "全 {recordCount} 件の記録",
  },
  Dashboard: {
    monthIncome: "今月の収入",
    monthExpense: "今月の支出",
    monthBalance: "今月の収支",
    recurring: "定期記録",
    photoEntry: "写真で記録",
    comingSoon: "近日公開",
    needsLedger: "先に家計簿を作成してください",
  },
} as const satisfies LocaleMessages["dashboardUi"];
