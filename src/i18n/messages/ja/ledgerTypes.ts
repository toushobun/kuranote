import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerTypes = {
  ledgerCurrencyOptions: {
    CNY: {
      label: "CNY 人民元",
    },
    JPY: {
      label: "JPY 日本円",
    },
    USD: {
      label: "USD 米ドル",
    },
    EUR: {
      label: "EUR ユーロ",
    },
    GBP: {
      label: "GBP 英ポンド",
    },
    KRW: {
      label: "KRW 韓国ウォン",
    },
    THB: {
      label: "THB タイバーツ",
    },
  },
  ledgerRoleLabels: {
    admin: "管理者",
    member: "メンバー",
    owner: "オーナー",
    viewer: "閲覧のみ",
  },
  ledgerInviteRoleLabels: {
    admin: "管理者（Admin）",
    member: "メンバー（Member）",
    viewer: "閲覧のみ（Viewer）",
  },
} as const satisfies LocaleMessages["ledgerTypes"];
