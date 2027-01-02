import type { LocaleMessages } from "../../localeMessagesType";

export const spendingDetail = {
  back: "Back",
  balanceLabel: "Current balance",
  countLabel: "Count",
  countValue: "{count} records",
  currentMonthLabels: {
    expense: "Spent this month",
    income: "Earned this month",
  },
  edit: "Edit {name}",
  latestLabel: "Latest",
  monthlyAverageLabel: "Monthly average",
  monthLabel: "Month {month}",
  monthlyTitles: {
    expense: "Monthly spending",
    income: "Monthly income",
  },
  monthDetailHint: "Tap again to see records",
  nextYear: "Next year",
  previousYear: "Previous year",
  rankingEmpty: "No records yet.",
  statisticsLabel: "Stats for {name}",
  totalLabels: {
    expense: "Total spent",
    income: "Total earned",
  },
  yearLabel: "{year}",
} as const satisfies LocaleMessages["spendingDetail"];
