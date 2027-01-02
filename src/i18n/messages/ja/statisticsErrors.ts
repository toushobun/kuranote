import type { LocaleMessages } from "../../localeMessagesType";

export const statisticsErrors = {
  statisticsError: {
    categoriesLoadFailed:
      "統計のカテゴリを読み込めませんでした。しばらくしてからもう一度お試しください。",
    dashboardAccountsLoadFailed:
      "ホームの口座サマリーを読み込めませんでした。しばらくしてからもう一度お試しください。",
    ledgerInvalid: "家計簿が存在しないか、削除済み、またはアクセスできません。",
    ledgerLoadFailed:
      "家計簿の情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
    monthlyLoadFailed:
      "統計データを読み込めませんでした。しばらくしてからもう一度お試しください。",
    relatedDataLoadFailed:
      "統計の関連データを読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["statisticsErrors"];
