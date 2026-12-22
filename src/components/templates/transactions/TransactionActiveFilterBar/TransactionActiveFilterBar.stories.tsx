import Box from "@mui/material/Box";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TransactionActiveFilterBar } from "./TransactionActiveFilterBar";

const meta = {
  title: "Templates/Transactions/TransactionActiveFilterBar",
  component: TransactionActiveFilterBar,
  args: {
    chips: [
      { key: "recordType", label: "支出" },
      { key: "date", label: "2026年12月" },
      { iconName: "coffee", key: "category", label: "饮食 / 咖啡" },
    ],
    onClear: () => undefined,
    onRemove: () => undefined,
  },
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 374, p: 1 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof TransactionActiveFilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "类型 / 日期 / 分类" };

export const MerchantAndGroup: Story = {
  name: "商家头像 + 分组（横向滑动）",
  args: {
    chips: [
      { key: "date", label: "2026/10/01〜2026/12/22" },
      {
        avatar: { iconUrl: null, id: "seven", kind: "merchant" },
        key: "merchantId",
        label: "7-Eleven",
      },
      {
        avatar: { iconUrl: null, id: "cash", kind: "account" },
        key: "accountId",
        label: "现金",
      },
      { key: "groupBy", label: "按日显示" },
    ],
  },
};

export const Loading: Story = {
  name: "读取中（不可点）",
  args: { disabled: true },
};
