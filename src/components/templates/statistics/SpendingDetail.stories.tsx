import Box from "@mui/material/Box";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { createSpendingSummary } from "test/mocks/spending";
import type {
  TransactionGroupSummaryItem,
  TransactionTimeGroupViewData,
} from "types/transactions";

import { categoryMergeTree } from "organisms/categories/CategoryMergeSection/categoryMergeFixtures";
import { AccountSpendingHero } from "organisms/accounts/AccountSpendingHero/AccountSpendingHero";
import { CategorySpendingHero } from "organisms/categories/CategorySpendingHero/CategorySpendingHero";
import { MerchantSpendingHero } from "organisms/merchants/MerchantSpendingHero/MerchantSpendingHero";
import { SpendingRankingCard } from "organisms/statistics/SpendingRankingCard/SpendingRankingCard";
import { bankAccountFixture } from "test/mocks/accounts";
import { createMerchantRow } from "test/mocks/merchants";

import { SpendingDetailTemplate } from "./SpendingDetail";

const summary = createSpendingSummary();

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
  title: "Templates/Statistics/SpendingDetailTemplate",
  component: SpendingDetailTemplate,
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
    hero: (
      <MerchantSpendingHero
        editHref="/merchants/m-1/edit"
        merchant={createMerchantRow({ display_name: "7-Eleven" })}
        summary={summary}
      />
    ),
    loadGroupItemsAction: async () => ({ groups: [], nextOffset: null }),
    loadMoreGroupsAction: async () => ({
      groupBy: "month",
      groups: [],
      nextOffset: null,
    }),
    loadSummaryAction: async (year) => createSpendingSummary({ year }),
    summary,
    timeGroupView,
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SpendingDetailTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "商家消费详情" };

const dining = categoryMergeTree[0];

const ranking = (
  <SpendingRankingCard
    categoryRanking={dining.children.map((child, index) => ({
      amount: String(120000 - index * 30000),
      iconName: child.icon_name,
      id: child.id,
      name: child.name,
      transactionCount: 40 - index * 10,
    }))}
    currency="JPY"
    merchantRanking={[
      {
        amount: "86000",
        iconUrl: null,
        id: "m-1",
        name: "吉野家",
        transactionCount: 32,
      },
      {
        amount: "52000",
        iconUrl: null,
        id: "m-2",
        name: "松屋",
        transactionCount: 20,
      },
    ]}
    returnTo="/categories"
    total={summary.expense}
  />
);

export const ParentCategory: Story = {
  args: {
    backHref: "/categories",
    hero: (
      <CategorySpendingHero
        category={dining}
        editHref="/categories?edit=1"
        summary={summary}
      />
    ),
    ranking,
  },
  name: "大分类详情（带排行）",
};

export const ChildCategory: Story = {
  args: {
    backHref: "/categories",
    hero: (
      <CategorySpendingHero
        category={{ ...dining.children[1], children: [] }}
        parentHref="/categories/1"
        parentName={dining.name}
        summary={summary}
      />
    ),
  },
  name: "小分类详情",
};

export const Account: Story = {
  args: {
    backHref: "/accounts",
    hero: (
      <AccountSpendingHero
        account={bankAccountFixture}
        editHref="/accounts/a-1/edit"
        summary={summary}
      />
    ),
    ranking,
  },
  name: "账户详情",
};
