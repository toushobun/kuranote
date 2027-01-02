import type { LocaleMessages } from "../../localeMessagesType";

export const repeatEntry = {
  title: "もう一度記録",
  backToHome: "ホームに戻る",
  periodTabs: "参照期間",
  periodLabels: {
    "1m": "直近 1 か月",
    "3m": "直近 3 か月",
    "1y": "直近 1 年",
  },
  pickMerchant: "お店を選ぶ",
  changeMerchant: "お店を変更",
  patterns: "注文",
  loading: "読み込み中",
  empty:
    "{period, select, 1m {直近 1 か月} 3m {直近 3 か月} other {直近 1 年}}の記録はありません",
  showYear: "直近 1 年を見る",
  count: "{count} 回",
  itemCount: "{count} 件",
  lastAmount: "前回 {amount}",
} as const satisfies LocaleMessages["repeatEntry"];
