import { selectedCandidate } from "organisms/transactions/TransactionLinkCandidatePanel/transactionLinkCandidateFixtures";
import type { TransactionFormInitialValues } from "organisms/transactions/TransactionForm/TransactionForm.types";
import type { MerchantEntrySuggestions } from "internal/transaction";
import type {
  ItemsStepOptions,
  TransactionStepFlowProps,
} from "organisms/transactions/TransactionStepFlow/TransactionStepFlow.types";

export const receiptItemsOptions: ItemsStepOptions = {
  categoryOptions: [
    {
      id: "lunch",
      name: "午餐",
      parentId: "food",
      parentName: "餐饮",
      type: "expense",
    },
    {
      id: "coffee",
      name: "咖啡",
      parentId: "drink",
      parentName: "饮料",
      type: "expense",
    },
    {
      id: "storage",
      name: "收纳",
      parentId: "daily",
      parentName: "日用品",
      type: "expense",
    },
    {
      id: "points",
      name: "积分返还",
      parentId: "other",
      parentName: "其他收入",
      type: "income",
    },
  ],
  multiAccountPaymentEnabled: true,
  transactionItemSpecialStatusEnabled: true,
};
/** 带系统分类「税费」的小票（#1414 合计改大自动加税费明细）。 */
export const receiptTaxItemsOptions: ItemsStepOptions = {
  ...receiptItemsOptions,
  categoryOptions: [
    ...receiptItemsOptions.categoryOptions,
    {
      id: "tax",
      name: "税费",
      parentId: "system",
      parentName: "系统分类",
      parentIconName: "bill",
      systemKey: "consumption_tax",
      type: "expense",
    },
  ],
  initialItems: [
    { categoryId: "lunch", amount: "800" },
    { categoryId: "storage", amount: "200" },
  ],
};
/** 另有系统分类「优惠抵扣」的小票（#835 合计改小自动加优惠抵扣明细）。 */
export const receiptDiscountItemsOptions: ItemsStepOptions = {
  ...receiptTaxItemsOptions,
  categoryOptions: [
    ...receiptTaxItemsOptions.categoryOptions,
    {
      id: "discount",
      name: "优惠抵扣",
      iconName: "coupon",
      parentId: "system",
      parentName: "系统分类",
      parentIconName: "bill",
      systemKey: "discount",
      type: "expense",
    },
  ],
};
/** 分类带 KuraNote 图标 key 的真实小票场景（按大分类分组显示）。 */
export const receiptIconItemsOptions: ItemsStepOptions = {
  ...receiptItemsOptions,
  categoryOptions: [
    {
      ...receiptItemsOptions.categoryOptions[0],
      name: "午餐",
      parentName: "饮食",
      iconName: "bento",
      parentIconName: "dining",
    },
    {
      ...receiptItemsOptions.categoryOptions[1],
      name: "咖啡",
      parentName: "饮料",
      iconName: "coffee",
      parentIconName: "juice",
    },
    {
      ...receiptItemsOptions.categoryOptions[2],
      name: "收纳",
      parentName: "日用品",
      iconName: "home",
      parentIconName: "toiletries",
    },
    {
      ...receiptItemsOptions.categoryOptions[3],
      name: "积分返还",
      parentName: "其他收入",
      iconName: "coin",
      parentIconName: "income",
    },
  ],
};
export const receiptSuggestions: MerchantEntrySuggestions = {
  automaticCategoryIds: ["lunch", "coffee"],
  recommendedAccountIds: [],
  quickAmounts: [
    {
      categoryId: "lunch",
      currency: "JPY",
      lastAmount: "498",
      frequentAmounts: ["398", "450", "520", "580"],
    },
    {
      categoryId: "coffee",
      currency: "JPY",
      lastAmount: "250",
      frequentAmounts: ["200"],
    },
    {
      categoryId: "lunch",
      currency: "CNY",
      lastAmount: "18.50",
      frequentAmounts: ["20.00"],
    },
  ],
};
export const filledItems = [
  { categoryId: "lunch", amount: "8000" },
  { categoryId: "storage", amount: "2000" },
];
export const twoPayments = [
  { accountId: "paypay", amount: "7000" },
  { accountId: "cash", amount: "3000" },
];

/** 小票测试数据：PayPay 付款与两条已填金额的明细。 */
export const receiptFlowFixture: Partial<TransactionStepFlowProps> = {
  itemsOptions: {
    ...receiptItemsOptions,
    initialItems: filledItems,
    initialPayments: [{ accountId: "paypay", amount: null }],
  },
};

export const savedRefundReceipt = {
  categoryOptions: [
    ...receiptItemsOptions.categoryOptions,
    {
      id: "refund-system",
      name: "退款",
      parentId: "special-income",
      parentName: "特殊收入",
      systemKey: "refund",
      type: "income",
    },
  ],
  items: [
    {
      id: "00000000-0000-4000-8000-000000008002",
      amount: "1980",
      businessNetAmount: "1000",
      businessStatus: {
        incomeLinkRole: "refund",
        offsetComposition: { refundAmount: "0", reimbursementAmount: "0" },
        settlementStatus: null,
        surplusAmount: "1000",
      },
      categoryId: "refund-system",
      refundCandidate: {
        ...selectedCandidate,
        amount: "980",
        refundedAmount: "1980",
        remainingRefundableAmount: "-1000",
        isSettled: true,
      },
      specialStatus: null,
    },
  ],
} satisfies {
  categoryOptions: ItemsStepOptions["categoryOptions"];
  items: TransactionFormInitialValues["items"];
};

/** 跨币种报销只读小票：整笔抵消与实际超额共用同一个原支出。 */
export function crossCurrencyReimbursementReceiptOptions(
  surplus = false,
): ItemsStepOptions {
  return {
    ...receiptIconItemsOptions,
    categoryOptions: [
      ...receiptIconItemsOptions.categoryOptions,
      {
        id: "reimbursement-system",
        name: "报销",
        parentId: "special-income",
        parentName: "特殊收入",
        systemKey: "reimbursement",
        type: "income",
      },
    ],
    initialPayments: [{ accountId: "cny", amount: null }],
    initialItems: [
      {
        id: "11471000-0000-4000-8000-000000000011",
        amount: surplus ? "85.00" : "84.00",
        businessNetAmount: surplus ? "1.01" : "0",
        categoryId: "reimbursement-system",
        reimbursementCandidate: {
          id: "11471000-0000-4000-8000-000000000001",
          transactionRecordId: "11472000-0000-4000-8000-000000000001",
          transactionAt: "2026-11-19T09:00:00+09:00",
          merchantId: "amazon",
          categoryName: "键盘",
          parentCategoryName: "数码",
          accountId: "paypay",
          accountCurrency: "JPY",
          amount: "2000",
          refundedAmount: "0",
          remainingRefundableAmount: "0",
          isSettled: true,
        },
        savedLinkAllocation: {
          actualTargetAmount: "2000",
          foldedBackAmount: surplus ? "83.99" : "84.00",
          convertedAmount: surplus ? "2024" : "2000",
          incomeCurrency: "CNY",
          targetCurrency: "JPY",
          rate: 23.8124,
          rateDate: "2026-11-20",
        },
      },
    ],
  };
}
