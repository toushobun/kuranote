import type { TransactionStepFlowProps } from "organisms/transactions/TransactionStepFlow/TransactionStepFlow.types";
const tags = [
  { id: "food", name: "餐饮", icon: "🍴", merchant_count: 1, sort_order: 0 },
  { id: "shop", name: "超市", icon: "🛒", merchant_count: 2, sort_order: 1 },
];
export const flowFixture: TransactionStepFlowProps = {
  open: true,
  ledgerId: "ledger-1",
  action: async () => ({}),
  merchants: [
    {
      id: "life",
      name: "LIFE超市",
      searchTexts: ["LIFE", "ライフ", "家附近"],
      icon_url: null,
      hasTransactions: true,
      tags: [tags[1]],
    },
    {
      id: "seven",
      name: "7-Eleven",
      searchTexts: [],
      icon_url: null,
      hasTransactions: true,
      tags: [tags[1]],
    },
    {
      id: "coffee",
      name: "星巴克",
      searchTexts: [],
      icon_url: null,
      hasTransactions: true,
      tags: [tags[0]],
    },
    {
      id: "new",
      name: "新开商家",
      searchTexts: [],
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
      holders: [{ display_name: "我" }],
    },
    {
      id: "paypay",
      name: "PayPay",
      type: "e_money",
      currency: "JPY",
      holders: [{ display_name: "我" }],
    },
    {
      id: "cny",
      name: "招商银行卡",
      type: "bank",
      currency: "CNY",
      holders: [{ display_name: "妻子" }],
    },
    {
      id: "bank",
      name: "乐天银行",
      type: "bank",
      currency: "JPY",
      holders: [{ display_name: "我" }],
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
