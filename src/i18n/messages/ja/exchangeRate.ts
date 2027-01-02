import type { LocaleMessages } from "../../localeMessagesType";

export const exchangeRate = {
  convertedAccountBalances: "外貨口座を含みます。最新レートで換算",
  missingRecordRates: "外貨の記録 {count} 件に為替レートがありません",
  missingAccountRates: "外貨口座 {count} 件に為替レートがありません",
} as const satisfies LocaleMessages["exchangeRate"];
