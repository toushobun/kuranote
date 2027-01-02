import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerSetupTemplate = {
  merchantTags: {
    supermarket: "スーパー",
    convenience_store: "コンビニ",
    restaurant: "飲食",
    shopping: "ショッピング・サブスク",
    department_store: "百貨店",
    transport: "交通",
    travel: "旅行・宿泊",
    entertainment: "レジャー",
    living_expenses: "公共料金・生活費",
    public_service: "公共サービス",
  },
  cashAccount: {
    jp: "日本円現金",
    cn: "人民元現金",
  },
} as const satisfies LocaleMessages["ledgerSetupTemplate"];
