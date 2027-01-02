import type { LocaleMessages } from "../../localeMessagesType";

export const statistics = {
  labels: {
    monthOverMonth:
      "vs last month {direction, select, down {↓} other {↑}}{percent}%",
    monthOverMonthFlat: "Same as last month",
    transactionCount: "{count} records",
    dayLabel: "{day}",
    dailyTrendAria: "{title}; highest on day {day}: {amount}",
  },
  page: {
    title: "Stats",
    monthSwitcher: {
      next: "Next month",
      previous: "Previous month",
    },
    flowTabsLabel: "Flow type",
    monthTotalLabels: {
      expense: "Spent this month",
      income: "Earned this month",
    },
    balanceLabel: "Net",
    dailyAverageLabels: {
      expense: "Daily average spending",
      income: "Daily average income",
    },
    mascotAlt: "Kitten counting coins",
    dailyTrendTitles: {
      expense: "Daily spending trend",
      income: "Daily income trend",
    },
    shareTitle: "Category share",
    shareCenterLabels: {
      expense: "Total spent",
      income: "Total earned",
    },
    shareOtherLabel: "Other",
    rankingTabsLabel: "Ranking type",
    rankingTabs: {
      category: "Category",
      merchant: "Merchant",
    },
    emptyRankingTitle: "No statistics yet",
    emptyRankingDescriptions: {
      expense: "No spending records this month yet.",
      income: "No income records this month yet.",
    },
  },
} as const satisfies LocaleMessages["statistics"];
