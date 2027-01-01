import type { ReceiptCreationData } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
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
  holders: [{ display_color: "jade" as const, display_name: "我" }],
};
export function receiptCreationData(
  overrides: { currency?: string } = {},
): NonNullable<ReceiptCreationData> {
  return {
    merchant: {
      matchPresetAction: async () => null,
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

export const receiptCreationPayments = [
  { accountId: "paypay", amount: "300" },
  { accountId: "cash", amount: "500" },
];
