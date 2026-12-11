import type { ReceiptCreationData } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import type { CategoryParentOption } from "types/categories";
import { getCategoryStoredName } from "utils/categoryNames";
import { getMerchantSearchTexts } from "utils/merchants";
import { flowFixture } from "./transactionStepFlow";
import {
  accountHolderOptionsFixture,
  accountPlaceholderHolderOptionsFixture,
} from "./accountHolders";
export const createdMerchant = {
  id: "new-merchant",
  name: "新商家",
  icon_url: null,
  hasTransactions: false,
  searchTexts: getMerchantSearchTexts({
    name: "新商家",
    aliases: [],
    note: null,
  }),
  tags: [],
};
export const createdAccount = {
  id: "new-account",
  name: "新账户",
  currency: "JPY",
  type: "cash" as const,
  holders: [{ display_name: "我" }],
};
export function receiptCreationData(
  overrides: { currency?: string } = {},
): NonNullable<ReceiptCreationData> {
  return {
    merchant: {
      createMerchantAction: async (_state, data) => ({
        createdMerchant: {
          ...createdMerchant,
          name: String(data.get("name")),
          searchTexts: getMerchantSearchTexts({
            name: String(data.get("name")),
            aliases: [],
            note: String(data.get("note") ?? "") || null,
          }),
          tags: flowFixture.merchantTags.filter((tag) =>
            data.getAll("tagIds").includes(tag.id),
          ),
        },
      }),
      fetchIconAction: async () => ({}),
      ledgerId: "ledger-1",
      tags: flowFixture.merchantTags,
    },
    account: {
      createAccountAction: async (_state, data) => ({
        createdAccount: {
          ...createdAccount,
          currency: overrides.currency ?? String(data.get("currency")),
          name: String(data.get("name")),
        },
      }),
      baseCurrency: "JPY",
      holderOptions: accountHolderOptionsFixture,
      placeholderHolderOptions: accountPlaceholderHolderOptionsFixture,
    },
  };
}

export const receiptCategoryParent = {
  id: "food",
  name: "餐饮",
  type: "expense" as const,
};

export function receiptCategoryCreationData(
  parentOptions: CategoryParentOption[] = [receiptCategoryParent],
): NonNullable<ReceiptCreationData> {
  return {
    ...receiptCreationData(),
    category: {
      parentOptions,
      createCategoryAction: async (_state, data) => {
        const iconName = String(data.get("iconName"));
        return {
          success: "新增成功",
          createdCategory: {
            id: "new-category",
            name: getCategoryStoredName(String(data.get("name")), iconName),
            iconName,
            parentId: String(data.get("parentId")),
            type: data.get("type") === "income" ? "income" : "expense",
          },
        };
      },
    },
  };
}

export const receiptCreationPayments = [
  { accountId: "paypay", amount: "300" },
  { accountId: "cash", amount: "500" },
];
