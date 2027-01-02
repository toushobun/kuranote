import type { LocaleMessages } from "../../localeMessagesType";

export const transactionFallbackLabels = {
  account: "不明な口座",
  category: "不明なカテゴリ",
  holder: "不明な名義人",
  member: "不明なメンバー",
  merchant: "不明なお店",
  parentCategory: "不明な大カテゴリ",
  subcategory: "不明な小カテゴリ",
  noMerchantLabel: "お店なし",
} as const satisfies LocaleMessages["transactionFallbackLabels"];
