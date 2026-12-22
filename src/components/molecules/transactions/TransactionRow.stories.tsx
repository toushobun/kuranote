import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import type { TransactionRowItem } from "types/transactions";

import { TransactionRow } from "./TransactionRow";
import {
  sharedPaymentAccountGroupRowItems,
  sharedPaymentAccountShareRowItem,
  sharedPaymentCategoryGroupRowItems,
  sharedPaymentMatchedItemsRowItem,
  sharedPaymentRowItem,
  sharedPaymentWithOriginalAmountRowItem,
} from "./transactionRowSharedPayment.testUtils";

// seed 9001: 業務スーパー 2026-06-05, expense, 2858 JPY, 4 categories
const expenseItem: TransactionRowItem = {
  id: "00000000-0000-4000-8000-000000009001",
  type: "expense",
  transaction_at: "2026-06-05T10:30:00.000Z",
  amount: "2858",
  account_name: "💴 日元现金",
  account_currency: "JPY",
  categoryItems: [
    {
      amount: "1280",
      categoryName: "🥬 做饭食材/调料",
      parentCategoryName: "🍽️ 饮食",
      categoryType: "expense",
    },
    {
      amount: "498",
      categoryName: "🧃 饮料",
      parentCategoryName: "🍽️ 饮食",
      categoryType: "expense",
    },
    {
      amount: "324",
      categoryName: "🍿 零食",
      parentCategoryName: "🍽️ 饮食",
      categoryType: "expense",
    },
    {
      amount: "756",
      categoryName: "🧴 日常用品",
      parentCategoryName: "🏠 生活用品",
      categoryType: "expense",
    },
  ],
  merchant_name: "業務スーパー",
  merchant_icon_url: null,
  note: "猪肉・鸡腿・蔬菜",
};

// seed 9016: 株式会社共逹 2026-06-01, income, 323000 JPY, 4 categories
const incomeItem: TransactionRowItem = {
  id: "00000000-0000-4000-8000-000000009016",
  type: "income",
  transaction_at: "2026-06-01T00:00:00.000Z",
  amount: "323000",
  account_name: "💴 日元现金",
  account_currency: "JPY",
  categoryItems: [
    {
      amount: "280000",
      categoryName: "💴 工资",
      parentCategoryName: "💰 工资收入",
      categoryType: "income",
    },
    {
      amount: "15000",
      categoryName: "💼 职务手当",
      parentCategoryName: "💰 工资收入",
      categoryType: "income",
    },
    {
      amount: "20000",
      categoryName: "🏠 住房手当",
      parentCategoryName: "💰 工资收入",
      categoryType: "income",
    },
    {
      amount: "8000",
      categoryName: "🚃 通勤手当",
      parentCategoryName: "💰 工资收入",
      categoryType: "income",
    },
  ],
  merchant_name: "株式会社共逹",
  merchant_icon_url: null,
  note: null,
};

const refundStatus = {
  incomeLinkRole: "refund",
  offsetComposition: { refundAmount: "0", reimbursementAmount: "0" },
  settlementStatus: null,
} as const;
const reimbursementStatus = {
  incomeLinkRole: "reimbursement",
  offsetComposition: { refundAmount: "0", reimbursementAmount: "0" },
  settlementStatus: null,
} as const;

const businessStatusItem: TransactionRowItem = {
  ...incomeItem,
  amount: "35000",
  categoryItems: [
    {
      amount: "15000",
      businessStatus: refundStatus,
      categoryName: "退款收入",
      parentCategoryName: "其他收入",
      categoryType: "income",
    },
    {
      amount: "20000",
      businessStatus: reimbursementStatus,
      categoryName: "报销收入",
      parentCategoryName: "其他收入",
      categoryType: "income",
    },
  ],
  merchant_name: "关联收入",
};

const refundSurplusIncomeItem: TransactionRowItem = {
  ...incomeItem,
  amount: "1000",
  originalAmount: "1980",
  categoryItems: [
    {
      amount: "1980",
      businessNetAmount: "1000",
      categoryName: "退款",
      categoryType: "income",
      parentCategoryName: "特殊收入",
      businessStatus: {
        incomeLinkRole: "refund",
        offsetComposition: { refundAmount: "0", reimbursementAmount: "0" },
        settlementStatus: null,
        surplusAmount: "1000",
      },
    },
  ],
};

const transferItem: TransactionRowItem = {
  id: "00000000-0000-4000-8000-000000009003",
  type: "transfer",
  transaction_at: "2026-06-02T12:54:00.000Z",
  amount: "50000",
  account_name: "💴 日元现金 → 🏦 储蓄账户",
  account_currency: "JPY",
  categoryItems: [],
  merchant_name: null,
  merchant_icon_url: null,
  note: null,
};

const crossCurrencyTransferItem: TransactionRowItem = {
  ...transferItem,
  account_name: "日元现金 → 招商银行卡",
  amount: "100000",
  transferTargetAmount: "4850",
  transferTargetCurrency: "CNY",
};

const meta = {
  title: "Molecules/Transactions/TransactionRow",
  component: TransactionRow,
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: "common.white", minHeight: "100vh" }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    item: expenseItem,
    receiptCard: true,
    showAccount: true,
    showTime: true,
  },
} satisfies Meta<typeof TransactionRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ExpenseFull: Story = {
  name: "普通支出",
};

export const Income: Story = {
  name: "收入记录",
  args: {
    item: incomeItem,
  },
};

export const BusinessStatuses: Story = {
  name: "退款与报销业务标签",
  args: {
    item: businessStatusItem,
  },
};

export const BusinessBadgeHeightComparison: Story = {
  name: "记录列表：右下角业务标签与行高对比",
  render: () => {
    const categoryOnlyItem: TransactionRowItem = {
      ...expenseItem,
      amount: "220",
      categoryItems: [
        {
          amount: "220",
          categoryName: "特产",
          parentCategoryName: "购物",
          categoryType: "expense",
        },
      ],
      merchant_name: "Rakuten",
      note: null,
    };
    const businessBadgeItem: TransactionRowItem = {
      ...categoryOnlyItem,
      id: "00000000-0000-4000-8000-000000009002",
      categoryItems: [
        {
          ...categoryOnlyItem.categoryItems[0],
          businessStatus: {
            incomeLinkRole: null,
            offsetComposition: {
              refundAmount: "0",
              reimbursementAmount: "0",
            },
            settlementStatus: "reimbursed",
          },
        },
      ],
      merchant_name: "日本铁路",
    };
    const longCategoryItem: TransactionRowItem = {
      ...businessBadgeItem,
      id: "00000000-0000-4000-8000-000000009004",
      categoryItems: [
        {
          ...businessBadgeItem.categoryItems[0],
          categoryName: "特别长的生活日用品与家庭采购分类名称需要在标签前省略",
        },
      ],
      merchant_name: "便利店",
    };

    return (
      <Box sx={{ maxWidth: 390 }}>
        <Stack divider={<Divider />}>
          <TransactionRow item={categoryOnlyItem} showTime />
          <TransactionRow item={businessBadgeItem} showTime />
          <TransactionRow item={refundSurplusIncomeItem} showTime />
          <TransactionRow item={longCategoryItem} showTime />
        </Stack>
      </Box>
    );
  },
};

export const MixedOffsetSettlement: Story = {
  name: "结算状态与退款报销核销构成",
  args: {
    item: {
      ...expenseItem,
      amount: "0",
      originalAmount: "2858",
      categoryItems: [
        {
          ...expenseItem.categoryItems[0],
          amount: "2858",
          businessStatus: {
            incomeLinkRole: null,
            offsetComposition: {
              refundAmount: "858",
              reimbursementAmount: "2000",
            },
            settlementStatus: "reimbursed",
          },
        },
      ],
    },
  },
};

export const AggregatedOffsetComposition: Story = {
  name: "多明细按维度汇总核销构成",
  args: {
    item: {
      ...expenseItem,
      categoryItems: [
        {
          ...expenseItem.categoryItems[0],
          businessStatus: {
            incomeLinkRole: null,
            offsetComposition: {
              refundAmount: "40",
              reimbursementAmount: "0",
            },
            settlementStatus: "pendingReimbursement",
          },
        },
        {
          ...expenseItem.categoryItems[1],
          businessStatus: {
            incomeLinkRole: null,
            offsetComposition: {
              refundAmount: "60",
              reimbursementAmount: "300",
            },
            settlementStatus: "pendingReimbursement",
          },
        },
      ],
    },
  },
};

export const PartiallyOffset: Story = {
  name: "单条明细部分抵扣（净额与原金额）",
  args: {
    item: {
      ...expenseItem,
      amount: "1658",
      originalAmount: "2858",
      categoryItems: [
        { ...expenseItem.categoryItems[0], businessNetAmount: "80" },
        ...expenseItem.categoryItems.slice(1),
      ],
    },
  },
};

export const PartiallyExcluded: Story = {
  name: "多明细部分抵扣（净额与原金额）",
  args: {
    item: {
      ...expenseItem,
      amount: "1578",
      originalAmount: "2858",
      categoryItems: [
        { ...expenseItem.categoryItems[0], businessNetAmount: "0" },
        ...expenseItem.categoryItems.slice(1),
      ],
    },
  },
};

export const FullyOffsetRefundIncome: Story = {
  name: "完全抵消的退款收入（净额与原金额）",
  args: {
    item: {
      ...businessStatusItem,
      amount: "0",
      originalAmount: "15000",
      categoryItems: businessStatusItem.categoryItems
        .slice(0, 1)
        .map((item) => ({ ...item, businessNetAmount: "0" })),
    },
  },
};

export const FullyOffsetReimbursementIncome: Story = {
  name: "完全抵消的报销收入（净额与原金额）",
  args: {
    item: {
      ...businessStatusItem,
      amount: "0",
      originalAmount: "20000",
      categoryItems: businessStatusItem.categoryItems
        .slice(1)
        .map((item) => ({ ...item, businessNetAmount: "0" })),
    },
  },
};

export const SingleAccount: Story = {
  name: "单账户记录（账户行显示账户名）",
  args: {
    item: {
      ...sharedPaymentRowItem,
      account_name: "我的账户",
    },
  },
};

export const MultipleAccounts: Story = {
  name: "多账户记录（首个账户 等 N 个账户）",
  args: {
    item: sharedPaymentRowItem,
  },
};

export const SharedPaymentAccountShare: Story = {
  name: "筛选账户：主金额为本账户份额",
  args: {
    item: sharedPaymentAccountShareRowItem,
  },
};

export const MultiAccountIncome: Story = {
  name: "筛选账户：多账户收入份额",
  args: {
    item: {
      ...sharedPaymentAccountShareRowItem,
      type: "income",
      amount: "7000",
      categoryItems: [
        {
          amount: "10000",
          categoryName: "积分返还",
          categoryType: "income",
          parentCategoryName: "其他收入",
        },
      ],
      merchant_name: "7-Eleven",
      record_total_amount: "10000",
    },
  },
};

export const SharedPaymentMatchedItems: Story = {
  name: "筛选账户 + 分类：主金额为明细全额，只显示整笔",
  args: {
    item: sharedPaymentMatchedItemsRowItem,
  },
};

export const SharedPaymentCategoryGroup: Story = {
  name: "筛选账户 + 按分类：组内行为命中该组的明细全额",
  args: {
    item: sharedPaymentCategoryGroupRowItems.treatment,
  },
};

export const SharedPaymentAccountGroup: Story = {
  name: "按账户分组：组内行为该账户的付款金额",
  args: {
    item: sharedPaymentAccountGroupRowItems.wife,
  },
};

export const SharedPaymentWithOriginalAmount: Story = {
  name: "共同支付行与原金额同时出现",
  args: {
    item: sharedPaymentWithOriginalAmountRowItem,
  },
};

export const SharedPaymentNarrow: Story = {
  name: "窄屏下共同支付行换行",
  decorators: [
    (Story) => (
      <Box sx={{ width: 240 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    item: sharedPaymentWithOriginalAmountRowItem,
  },
};

export const TransferWithFee: Story = {
  name: "同币种转账：第二排显示手续费",
  args: { item: { ...transferItem, transferFeeAmount: "220" } },
};

export const CrossCurrencyTransferWithFee: Story = {
  name: "跨币种转账：首排到账金额、第二排手续费",
  args: { item: { ...crossCurrencyTransferItem, transferFeeAmount: "220" } },
};

export const Transfer: Story = {
  name: "转账记录",
  args: {
    item: transferItem,
  },
};

export const NoMetaRow: Story = {
  name: "第二行全部为空",
  args: {
    item: {
      ...expenseItem,
      note: null,
    },
    showAccount: false,
    showTime: false,
  },
};

export const NoMerchant: Story = {
  name: "无商家",
  args: {
    item: {
      ...expenseItem,
      merchant_name: null,
      merchant_icon_url: null,
    },
  },
};

export const ZeroAmount: Story = {
  name: "金额为 0",
  args: {
    item: {
      ...expenseItem,
      amount: "0",
      categoryItems: [
        {
          amount: "0",
          categoryName: "💸 金额调整",
          parentCategoryName: "📋 其他",
          categoryType: "expense",
        },
      ],
    },
  },
};

export const FutureDate: Story = {
  name: "未来日期",
  args: {
    item: {
      ...expenseItem,
      transaction_at: "2026-12-31T14:30:00.000Z",
    },
  },
};

export const TwoCategories: Story = {
  name: "小分类 2 项",
  args: {
    item: {
      ...expenseItem,
      amount: "656",
      categoryItems: [
        {
          amount: "498",
          categoryName: "🍱 便当",
          parentCategoryName: "🍽️ 饮食",
          categoryType: "expense",
        },
        {
          amount: "158",
          categoryName: "🧃 饮料",
          parentCategoryName: "🍽️ 饮食",
          categoryType: "expense",
        },
      ],
    },
  },
};

export const ThreeCategories: Story = {
  name: "小分类 3 项",
  args: {
    item: {
      ...expenseItem,
      amount: "1162",
      categoryItems: [
        {
          amount: "645",
          categoryName: "🥬 做饭食材/调料",
          parentCategoryName: "🍽️ 饮食",
          categoryType: "expense",
        },
        {
          amount: "328",
          categoryName: "🍎 水果",
          parentCategoryName: "🍽️ 饮食",
          categoryType: "expense",
        },
        {
          amount: "189",
          categoryName: "🍿 零食",
          parentCategoryName: "🍽️ 饮食",
          categoryType: "expense",
        },
      ],
    },
  },
};

export const ManyExpenseCategories: Story = {
  name: "小分类 4 项以上（净支出）",
  args: {
    item: {
      ...expenseItem,
    },
  },
};

export const MixedIncomeNet: Story = {
  name: "混合收支（净收入）",
  args: {
    item: {
      ...incomeItem,
      amount: "278800",
      categoryItems: [
        {
          amount: "1200",
          categoryName: "🍜 外食",
          parentCategoryName: "🍽️ 饮食",
          categoryType: "expense",
        },
        {
          amount: "280000",
          categoryName: "💴 工资",
          parentCategoryName: "💰 工资收入",
          categoryType: "income",
        },
      ],
    },
  },
};

export const ManyIncomeCategories: Story = {
  name: "小分类 4 项以上（净收入）",
  args: {
    item: {
      ...incomeItem,
    },
  },
};

export const TitleAlignmentAndMetaSpacingComparison: Story = {
  name: "商家名与金额对齐及元信息行间距对比",
  render: () => (
    <Stack divider={<Divider />}>
      {/* 同时覆盖真实明细列表的 15px 金额和小票卡片的 18px 金额，
          用于核对第一行文字基线及第一行到 meta 行的垂直间距。 */}
      <TransactionRow
        item={{ ...expenseItem, originalAmount: "3000" }}
        receiptCard={false}
        showAccount
        showTime
      />
      <TransactionRow
        item={{ ...expenseItem, originalAmount: "3000" }}
        receiptCard
        showAccount
        showTime
      />
    </Stack>
  ),
};

export const MerchantToMetaGapComparison: Story = {
  name: "商家名到元信息行间距对比",
  render: () => {
    const adjustedItem: TransactionRowItem = {
      ...expenseItem,
      amount: "1578",
      originalAmount: "2858",
      categoryItems: [
        { ...expenseItem.categoryItems[0], businessNetAmount: "0" },
        ...expenseItem.categoryItems.slice(1),
      ],
    };
    const longMetaItem: TransactionRowItem = {
      ...expenseItem,
      account_name: "💴 很长的家庭共同日元现金账户名称",
      note: "这是一条很长的备注内容用于对比换行表现",
    };
    const comparisonItems: TransactionRowItem[] = [
      expenseItem,
      adjustedItem,
      longMetaItem,
      {
        ...adjustedItem,
        account_name: longMetaItem.account_name,
        note: longMetaItem.note,
      },
    ];

    return (
      <Stack divider={<Divider />}>
        {comparisonItems.map((item) => (
          <TransactionRow
            item={item}
            key={`${item.id}-${item.originalAmount ?? "ordinary"}-${item.account_name}`}
            receiptCard={false}
            showAccount
            showTime
          />
        ))}
      </Stack>
    );
  },
};

export const ManyDetailsLongNotePendingReimbursement: Story = {
  name: "390px：多明细、长备注与待报销标签",
  decorators: [
    (Story) => (
      <Box sx={{ width: 390 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    receiptCard: false,
    item: {
      ...expenseItem,
      merchant_name: "优衣库",
      note: "945测试 优衣库 多明细，发票需要和公司报销申请一起提交，备注内容比较长",
      categoryItems: [
        {
          ...expenseItem.categoryItems[0],
          businessStatus: {
            incomeLinkRole: null,
            offsetComposition: {
              refundAmount: "0",
              reimbursementAmount: "0",
            },
            settlementStatus: "pendingReimbursement",
          },
        },
        ...expenseItem.categoryItems.slice(1),
      ],
    },
  },
};

export const LongText: Story = {
  name: "长商家名 / 长备注",
  args: {
    item: {
      ...expenseItem,
      merchant_name:
        "非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常长的商家名称便利店",
      note: "这是一条非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常长的备注内容",
    } as TransactionRowItem,
  },
};

/** #1078：原支出抵消到零，倒赚仅属于退款收入记录。 */
export const FullyRefundedExpense1078: Story = {
  name: "原支出已全额退款（无倒赚标签）",
  args: {
    item: {
      ...expenseItem,
      amount: "0",
      originalAmount: "980",
      categoryItems: [
        {
          amount: "980",
          businessNetAmount: "0",
          categoryName: "采购",
          categoryType: "expense",
          parentCategoryName: "日常",
          businessStatus: {
            incomeLinkRole: null,
            offsetComposition: {
              refundAmount: "980",
              reimbursementAmount: "0",
            },
            settlementStatus: "reimbursed",
          },
        },
      ],
    },
  },
};

export const CrossCurrencyTransfer247: Story = {
  name: "跨币种转账：无手续费、首排到账金额",
  args: { item: crossCurrencyTransferItem, receiptCard: false },
};

export const RefundSurplusIncome1078: Story = {
  name: "退款收入净额 +¥1,000 · 倒赚 ¥1,000",
  args: {
    item: refundSurplusIncomeItem,
  },
};

export const UploadStatuses: Story = {
  name: "待上传：上传中 / 未上传（#1270）",
  render: (args) => (
    <Stack divider={<Divider />}>
      <TransactionRow
        {...args}
        item={{ ...expenseItem, uploadStatus: "uploading" }}
      />
      <TransactionRow
        {...args}
        item={{ ...incomeItem, uploadStatus: "failed" }}
      />
    </Stack>
  ),
};
