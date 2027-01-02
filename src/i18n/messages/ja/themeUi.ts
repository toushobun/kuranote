import type { LocaleMessages } from "../../localeMessagesType";

export const themeUi = {
  TransactionColorSchemePicker: {
    title: "収支の色",
    expense_green_income_red: "支出 緑 / 収入 赤",
    expense_red_income_green: "支出 赤 / 収入 緑",
    expense: "支出",
    income: "収入",
    selected: "選択中",
  },
  UserThemePicker: {
    title: "テーマ",
    switchTo: "{name}に切り替え",
  },
} as const satisfies LocaleMessages["themeUi"];
