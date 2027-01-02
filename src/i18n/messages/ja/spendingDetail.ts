import type { LocaleMessages } from "../../localeMessagesType";

export const spendingDetail = {
  back: "戻る",
  balanceLabel: "現在の残高",
  countLabel: "件数",
  countValue: "{count} 件",
  currentMonthLabels: {
    expense: "今月の支出",
    income: "今月の収入",
  },
  edit: "{name}を編集",
  latestLabel: "最新",
  monthlyAverageLabel: "月平均",
  monthLabel: "{month}月",
  monthlyTitles: {
    expense: "月別の支出",
    income: "月別の収入",
  },
  monthDetailHint: "もう一度タップで明細を表示",
  nextYear: "翌年",
  previousYear: "前年",
  rankingEmpty: "まだ記録がありません。",
  statisticsLabel: "{name}の統計",
  totalLabels: {
    expense: "累計支出",
    income: "累計収入",
  },
  yearLabel: "{year}年",
} as const satisfies LocaleMessages["spendingDetail"];
