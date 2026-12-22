import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { fn } from "storybook/test";

import { merchantStepFixture } from "test/mocks/transactionStepFlow";
import {
  emptyTransactionFilterOptions,
  type TransactionFilterOptions,
  type TransactionFilters,
  type TransactionGroupBy,
} from "types/transactions";

import { TransactionFilterSheet } from "./TransactionFilterSheet";

const filterOptions: TransactionFilterOptions = {
  ...emptyTransactionFilterOptions,
  accounts: [
    { currency: "JPY", id: "bank", name: "三井住友银行", type: "bank" },
    { currency: "JPY", id: "cash", name: "现金", type: "cash" },
  ],
  categories: [
    category("food", "饮食", null, "food"),
    category("lunch", "午餐", "food", "bento"),
    category("coffee", "咖啡", "food", "coffee"),
    category("transport", "交通", null, "bus"),
    category("train", "电车", "transport", "bullet-train"),
  ],
  frequentMerchants: merchantStepFixture.frequentMerchants,
  holders: [
    { id: "holder-me", name: "鄧淞文" },
    { id: "holder-wife", name: "妻" },
    { id: "none", name: "未指定持有人" },
  ],
  members: [
    { id: "member-me", name: "我" },
    { id: "member-wife", name: "妻" },
  ],
  merchantTags: merchantStepFixture.merchantTags,
  merchants: merchantStepFixture.merchants,
  transactionItemSpecialStatusEnabled: true,
};

function category(
  id: string,
  name: string,
  parentId: string | null,
  iconName: string,
) {
  const parentNames: Record<string, string> = {
    food: "饮食",
    transport: "交通",
  };
  return {
    iconName,
    id,
    name,
    parentId,
    parentName: parentId ? parentNames[parentId] : null,
    type: "expense" as const,
  };
}

function InteractiveSheet({
  initialFilters,
}: {
  initialFilters: TransactionFilters;
}) {
  const [filters, setFilters] = useState(initialFilters);
  const [groupBy, setGroupBy] = useState<TransactionGroupBy>("month");
  return (
    <TransactionFilterSheet
      draftFilters={filters}
      draftGroupBy={groupBy}
      filterOptions={filterOptions}
      isPending={false}
      onApply={fn()}
      onChangeFilters={setFilters}
      onChangeGroupBy={setGroupBy}
      onClose={fn()}
      onReset={() => {
        setFilters({ recordType: "all" });
        setGroupBy("month");
      }}
      open
    />
  );
}

const meta = {
  title: "Templates/Transactions/TransactionFilterSheet",
  component: InteractiveSheet,
  args: { initialFilters: { recordType: "all" } },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof InteractiveSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "未筛选" };

export const Selected: Story = {
  name: "支出 / 本月 / 分类已选",
  args: {
    initialFilters: {
      categoryId: "coffee",
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
      merchantId: "coffee",
      recordType: "expense",
    },
  },
};

export const CustomDate: Story = {
  name: "自定义日期",
  args: {
    initialFilters: {
      dateFrom: "2026-10-01",
      dateTo: "2026-12-22",
      recordType: "all",
    },
  },
};
