import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { createMerchantRow } from "test/mocks/merchants";

import { MerchantRow } from "./MerchantRow";

const meta = {
  title: "Organisms/Merchants/MerchantRow",
  component: MerchantRow,
  args: {
    canManageMerchants: true,
    caption: "公司楼下",
    merchant: createMerchantRow({ display_name: "麦当劳" }),
  },
} satisfies Meta<typeof MerchantRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sortable: Story = {
  name: "分组内（可拖动）",
  args: { handleProps: {} },
};

export const SearchResult: Story = {
  name: "搜索结果",
  args: { caption: "餐饮 · 别名：マクドナルド" },
};

export const ReadOnly: Story = {
  name: "只读成员",
  args: { canManageMerchants: false },
};
