import Box from "@mui/material/Box";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { createMerchantSpendingSummary } from "test/mocks/merchantSpending";
import type {
  TransactionGroupSummaryItem,
  TransactionTimeGroupViewData,
} from "types/transactions";

import { MerchantDetailTemplate } from "./MerchantDetail";

const summary = createMerchantSpendingSummary();

const groups: TransactionGroupSummaryItem[] = [...summary.months]
  .reverse()
  .map((month) => ({
    id: `month:${month.key}`,
    key: month.key,
    label: `2026年${Number(month.key.slice(5))}月`,
    summary: {
      balance: `-${month.expense}`,
      currency: "JPY",
      expense: month.expense,
      income: "0",
    },
    transactionCount: month.transactionCount,
  }));

const timeGroupView: TransactionTimeGroupViewData = {
  groupBy: "month",
  groups,
  initialDateGroupsByGroupId: {},
  initialExpandedGroupId: null,
  initialNextItemOffsetByGroupId: {},
  nextOffset: null,
};

const meta = {
  title: "Templates/Merchants/MerchantDetailTemplate",
  component: MerchantDetailTemplate,
  // 页面框架按 AppShell 外框（手机 px: 2、py: 4）抵消边距。
  decorators: [
    (Story) => (
      <Box sx={{ px: 2, py: 4 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    backHref: "/merchants",
    canManageMerchants: true,
    loadGroupItemsAction: async () => ({ groups: [], nextOffset: null }),
    loadMoreGroupsAction: async () => ({
      groupBy: "month",
      groups: [],
      nextOffset: null,
    }),
    loadSummaryAction: async (year) => createMerchantSpendingSummary({ year }),
    merchant: {
      display_name: "7-Eleven",
      icon_url: null,
      id: "00000000-0000-4000-8000-000000001001",
      tags: [],
    },
    summary,
    timeGroupView,
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof MerchantDetailTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "商家消费详情" };

export const Member: Story = {
  args: { canManageMerchants: false },
  name: "普通成员（没有编辑铅笔）",
};
