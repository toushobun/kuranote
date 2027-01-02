import type { LocaleMessages } from "../../localeMessagesType";

export const transactionFallbackLabels = {
  account: "Unknown account",
  category: "Unknown category",
  holder: "Unknown holder",
  member: "Unknown member",
  merchant: "Unknown merchant",
  parentCategory: "Unknown category group",
  subcategory: "Unknown subcategory",
  noMerchantLabel: "No merchant",
} as const satisfies LocaleMessages["transactionFallbackLabels"];
