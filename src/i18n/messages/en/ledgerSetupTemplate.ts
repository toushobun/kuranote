import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerSetupTemplate = {
  merchantTags: {
    supermarket: "Supermarkets",
    convenience_store: "Convenience stores",
    restaurant: "Dining",
    shopping: "Shopping & subscriptions",
    department_store: "Department stores",
    transport: "Transport",
    travel: "Travel & lodging",
    entertainment: "Entertainment",
    living_expenses: "Bills & utilities",
    public_service: "Public services",
  },
  cashAccount: {
    jp: "JPY cash",
    cn: "CNY cash",
  },
} as const satisfies LocaleMessages["ledgerSetupTemplate"];
