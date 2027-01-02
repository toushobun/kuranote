import type { LocaleMessages } from "../../localeMessagesType";

export const kuraIcon = {
  kuraIconRegistry: {
    account: {
      label: "口座",
    },
    category: {
      label: "カテゴリ",
    },
    home: {
      label: "ホーム",
    },
    merchant: {
      label: "お店",
    },
    profile: {
      label: "マイページ",
    },
    quickRecord: {
      label: "記録する",
    },
    settings: {
      label: "設定",
    },
    statistics: {
      label: "統計",
    },
    transactions: {
      label: "明細",
    },
  },
} as const satisfies LocaleMessages["kuraIcon"];
