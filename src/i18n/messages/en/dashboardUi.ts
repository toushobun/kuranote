import type { LocaleMessages } from "../../localeMessagesType";

export const dashboardUi = {
  DashboardRecentTransactions: {
    empty: "No records yet.",
    title: "Recent records",
    viewAll: "View all",
    noLedgerTitle: "Create a ledger first",
    noLedgerDescription:
      "Once you create a ledger, your recent records appear here",
  },
  DashboardMonthSummaryCard: {
    title: "Account balances",
    noLedgerBadge: "Waiting for a ledger",
    empty: "No account balance data yet.",
    noLedgerDescription: "No ledger yet, so balances cannot be shown",
    createLedger: "Create your first ledger",
  },
  DashboardRecurringReminders: {
    title: "To record",
    manage: "Recurring",
    more: "{count} more",
    pendingAmount: "To enter",
  },
  PeriodExpenseCard: {
    recordCount: "{recordCount} records",
  },
  Dashboard: {
    monthIncome: "Income this month",
    monthExpense: "Spent this month",
    monthBalance: "Net this month",
    recurring: "Recurring",
    photoEntry: "Photo entry",
    comingSoon: "Coming soon",
    needsLedger: "Create a ledger first",
  },
} as const satisfies LocaleMessages["dashboardUi"];
