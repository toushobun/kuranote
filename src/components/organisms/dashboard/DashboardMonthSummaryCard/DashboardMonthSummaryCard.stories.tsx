import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { createDashboardAccountSummary } from "@/test/mocks/dashboard";

import { DashboardMonthSummaryCard } from "./DashboardMonthSummaryCard";

const meta = {
  title: "Organisms/Dashboard/MonthSummaryCard",
  component: DashboardMonthSummaryCard,
  args: {
    accounts: [
      createDashboardAccountSummary(),
      createDashboardAccountSummary({
        balance: "128000",
        iconUrl: "/apple-touch-icon.png",
        id: "00000000-0000-4000-8000-000000008002",
        name: "有图标的账户",
      }),
    ],
    hasLedger: true,
    monthLabel: "2026年5月",
    onCreateLedger: fn(),
  },
} satisfies Meta<typeof DashboardMonthSummaryCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "月度汇总卡",
};

export const NoLedger: Story = {
  name: "无账本引导",
  args: {
    accounts: [],
    hasLedger: false,
  },
};
