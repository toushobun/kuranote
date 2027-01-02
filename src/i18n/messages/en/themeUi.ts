import type { LocaleMessages } from "../../localeMessagesType";

export const themeUi = {
  TransactionColorSchemePicker: {
    title: "Income & expense colors",
    expense_green_income_red: "Expense green / Income red",
    expense_red_income_green: "Expense red / Income green",
    expense: "Expense",
    income: "Income",
    selected: "Selected",
  },
  UserThemePicker: {
    title: "Theme",
    switchTo: "Switch to {name}",
  },
} as const satisfies LocaleMessages["themeUi"];
