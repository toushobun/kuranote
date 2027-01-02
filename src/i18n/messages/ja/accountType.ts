import type { LocaleMessages } from "../../localeMessagesType";

export const accountType = {
  accountTypeOptions: {
    cash: {
      label: "現金",
    },
    bank: {
      label: "銀行口座",
    },
    credit_card: {
      label: "クレジットカード",
    },
    e_money: {
      label: "電子マネー",
    },
    other: {
      label: "その他",
    },
  },
} as const satisfies LocaleMessages["accountType"];
