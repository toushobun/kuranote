import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { CategoriesTemplate } from "./Categories";

const categories = [
  {
    children: [
      {
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "noodles",
        id: "00000000-0000-4000-8000-000000000102",
        name: "外食",
        parent_id: "00000000-0000-4000-8000-000000000101",
        sort_order: 10,
        type: "expense" as const,
      },
    ],
    created_at: "2026-01-01T00:00:00.000Z",
    icon_name: "dining",
    id: "00000000-0000-4000-8000-000000000101",
    name: "餐饮",
    parent_id: null,
    sort_order: 10,
    type: "expense" as const,
  },
  {
    children: [
      {
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "cash",
        id: "00000000-0000-4000-8000-000000000104",
        name: "固定工资",
        parent_id: "00000000-0000-4000-8000-000000000103",
        sort_order: 10,
        type: "income" as const,
      },
    ],
    created_at: "2026-01-01T00:00:00.000Z",
    icon_name: "income",
    id: "00000000-0000-4000-8000-000000000103",
    name: "工资",
    parent_id: null,
    sort_order: 10,
    type: "income" as const,
  },
];

const meta = {
  title: "Templates/Categories/CategoriesTemplate",
  component: CategoriesTemplate,
  args: {
    archiveCategoryAction: async () => {},
    categories,
    createCategoryAction: async () => {},
    loadRecordCountsAction: async () => ({ recordCounts: {} }),
    mergeCategoryAction: async () => {},
    moveCategoryAction: async () => ({}),
    onMoveFeedback: () => {},
    onReorderError: () => {},
    parentOptions: categories.map((category) => ({
      id: category.id,
      name: category.name,
      type: category.type,
    })),
    reorderCategoryAction: async () => ({}),
    updateCategoryAction: async () => {},
  },
} satisfies Meta<typeof CategoriesTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "分类管理页面",
};
