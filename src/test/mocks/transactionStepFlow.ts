import type { TransactionStepFlowProps } from "organisms/transactions/TransactionStepFlow/TransactionStepFlow.types";
import { getMerchantSearchTexts } from "utils/merchants";
const tags = [
  {
    id: "food",
    name: "餐饮",
    icon: "dining",
    merchant_count: 1,
    sort_order: 0,
  },
  {
    id: "shop",
    name: "超市",
    icon: "supermarket",
    merchant_count: 2,
    sort_order: 1,
  },
];
export const flowFixture: TransactionStepFlowProps = {
  open: true,
  ledgerId: "ledger-1",
  action: async () => ({}),
  merchants: [
    {
      id: "life",
      name: "LIFE超市",
      searchTexts: getMerchantSearchTexts({
        name: "LIFE",
        aliases: [{ alias: "LIFE超市" }, { alias: "ライフ" }],
        note: "家附近",
      }),
      icon_url: null,
      hasTransactions: true,
      tags: [tags[1]],
    },
    {
      id: "seven",
      name: "7-Eleven",
      searchTexts: getMerchantSearchTexts({
        name: "7-Eleven",
        aliases: [],
        note: null,
      }),
      icon_url: null,
      hasTransactions: true,
      tags: [tags[1]],
    },
    {
      id: "coffee",
      name: "星巴克",
      searchTexts: getMerchantSearchTexts({
        name: "星巴克",
        aliases: [],
        note: null,
      }),
      icon_url: null,
      hasTransactions: true,
      tags: [tags[0]],
    },
    {
      id: "new",
      name: "新开商家",
      searchTexts: getMerchantSearchTexts({
        name: "新开商家",
        aliases: [],
        note: null,
      }),
      icon_url: null,
      hasTransactions: false,
      tags: [],
    },
  ],
  merchantTags: tags,
  frequentMerchants: [
    { merchantId: "seven", recordCount: 20 },
    { merchantId: "life", recordCount: 10 },
    { merchantId: "coffee", recordCount: 5 },
  ],
  accounts: [
    {
      id: "cash",
      name: "现金",
      type: "cash",
      currency: "JPY",
      color: "jade",
      holders: [{ display_color: "jade", display_name: "我" }],
    },
    {
      id: "paypay",
      name: "PayPay",
      type: "e_money",
      currency: "JPY",
      color: "jade",
      holders: [{ display_color: "jade", display_name: "我" }],
    },
    {
      id: "cny",
      name: "招商银行卡",
      type: "bank",
      currency: "CNY",
      color: "sakura",
      holders: [{ display_color: "sakura", display_name: "妻子" }],
    },
    {
      id: "bank",
      name: "乐天银行",
      type: "bank",
      currency: "JPY",
      color: "jade",
      holders: [{ display_color: "jade", display_name: "我" }],
    },
  ],
  suggestions: {
    recommendedAccountIds: ["paypay", "cash", "cny"],
    automaticCategoryIds: [],
    quickAmounts: [],
  },
  onClose: () => {},
  onMethodChange: () => {},
  onMerchantSelect: () => {},
  onAccountSelect: () => {},
  onAddPresets: () => {},
};

export const merchantStepFixture = {
  merchants: flowFixture.merchants,
  merchantTags: flowFixture.merchantTags,
  frequentMerchants: flowFixture.frequentMerchants,
  onSelect: flowFixture.onMerchantSelect,
  onAddMerchant: () => {},
  onAddPresets: flowFixture.onAddPresets,
};
export const accountStepFixture = {
  accounts: flowFixture.accounts,
  recommendedAccountIds: flowFixture.suggestions?.recommendedAccountIds,
  onSelect: flowFixture.onAccountSelect,
  onAddAccount: () => {},
};
