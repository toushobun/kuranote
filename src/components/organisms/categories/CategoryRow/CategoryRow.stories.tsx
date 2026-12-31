import Box from "@mui/material/Box";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import type { Category } from "types/categories";

import { CategoryRow } from "./CategoryRow";

const category: Category = {
  created_at: "2026-01-01T00:00:00.000Z",
  icon_name: "noodles",
  id: "00000000-0000-4000-8000-000000000103",
  name: "外食",
  parent_id: "00000000-0000-4000-8000-000000000101",
  sort_order: 10,
  type: "expense",
};

const meta = {
  title: "Organisms/Categories/CategoryRow",
  component: CategoryRow,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 480, p: 2 }}>
        <DataItemCard disablePadding sx={{ px: dataItemCardPadding }}>
          <Story />
        </DataItemCard>
      </Box>
    ),
  ],
  args: {
    canManageCategories: true,
    category,
    detailHref: "/categories/00000000-0000-4000-8000-000000000103",
    handleProps: {},
    onEdit: () => {},
  },
} satisfies Meta<typeof CategoryRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "小分类行" };

export const SearchResult: Story = {
  name: "搜索结果（小字写所属大分类）",
  args: { caption: "餐饮", handleProps: undefined },
};

export const System: Story = {
  name: "系统分类",
  args: {
    category: { ...category, name: "手续费", system_key: "transfer_fee" },
  },
};

export const ReadOnly: Story = {
  name: "只读",
  args: { canManageCategories: false },
};
