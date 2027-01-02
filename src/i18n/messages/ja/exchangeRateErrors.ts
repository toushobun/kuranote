import type { LocaleMessages } from "../../localeMessagesType";

export const exchangeRateErrors = {
  exchangeRateError: {
    invalidResponse: "為替レートのデータ形式が正しくありません",
    providerFailed: "参考為替レートを取得できませんでした",
    readFailed: "為替レートを読み込めませんでした",
    writeFailed: "為替レートを保存できませんでした",
  },
} as const satisfies LocaleMessages["exchangeRateErrors"];
