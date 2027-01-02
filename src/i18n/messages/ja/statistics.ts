import type { LocaleMessages } from "../../localeMessagesType";

export const statistics = {
  labels: {
    monthOverMonth: "前月比 {direction, select, down {↓} other {↑}}{percent}%",
    monthOverMonthFlat: "前月比 横ばい",
    transactionCount: "{count} 件",
    dayLabel: "{day}日",
    dailyTrendAria: "{title}、最も多いのは {day} 日の {amount}",
  },
  page: {
    title: "統計",
    monthSwitcher: {
      next: "翌月",
      previous: "前月",
    },
    flowTabsLabel: "収支の種類",
    monthTotalLabels: {
      expense: "今月の支出",
      income: "今月の収入",
    },
    balanceLabel: "収支",
    dailyAverageLabels: {
      expense: "1 日平均の支出",
      income: "1 日平均の収入",
    },
    mascotAlt: "コインを数える子猫",
    dailyTrendTitles: {
      expense: "日別の支出推移",
      income: "日別の収入推移",
    },
    shareTitle: "カテゴリ別の割合",
    shareCenterLabels: {
      expense: "支出合計",
      income: "収入合計",
    },
    shareOtherLabel: "その他",
    rankingTabsLabel: "ランキングの種類",
    rankingTabs: {
      category: "カテゴリ",
      merchant: "お店",
    },
    emptyRankingTitle: "統計データがありません",
    emptyRankingDescriptions: {
      expense: "今月の支出の記録はまだありません。",
      income: "今月の収入の記録はまだありません。",
    },
  },
} as const satisfies LocaleMessages["statistics"];
