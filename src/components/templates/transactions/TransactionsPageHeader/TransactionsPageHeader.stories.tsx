import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TransactionsPageHeader } from "./TransactionsPageHeader";

const meta = {
  title: "Templates/Transactions/TransactionsPageHeader",
  component: TransactionsPageHeader,
} satisfies Meta<typeof TransactionsPageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "默认" };

export const WithActiveFilters: Story = {
  name: "有筛选条件",
  args: { hasActiveDisplaySettings: true },
};
