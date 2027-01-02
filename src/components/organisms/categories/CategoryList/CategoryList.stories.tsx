import Stack from "@mui/material/Stack";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";

import { CategoryList } from "./CategoryList";
import {
  CategoryListToolbar,
  useCategoryListFilters,
} from "./CategoryListToolbar";

/** 页面上支出/收入与搜索框在顶部固定的一排里，这里一起显示。 */
function CategoryListWithToolbar(
  props: Omit<Parameters<typeof CategoryList>[0], "filters">,
) {
  const filters = useCategoryListFilters();
  return (
    <Stack spacing={2.5}>
      <CategoryListToolbar filters={filters} />
      <CategoryList {...props} filters={filters} />
    </Stack>
  );
}

const categories = [
  {
    children: [
      {
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "bread",
        id: "00000000-0000-4000-8000-000000000103",
        name: "早餐",
        parent_id: "00000000-0000-4000-8000-000000000101",
        sort_order: 10,
        type: "expense" as const,
      },
      {
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "noodles",
        id: "00000000-0000-4000-8000-000000000104",
        name: "外食",
        parent_id: "00000000-0000-4000-8000-000000000101",
        sort_order: 20,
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
    children: [],
    created_at: "2026-01-01T00:00:00.000Z",
    icon_name: "supermarket",
    id: "00000000-0000-4000-8000-000000000102",
    name: "日常购物",
    parent_id: null,
    sort_order: 20,
    type: "expense" as const,
  },
  {
    children: [
      {
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "cash",
        id: "00000000-0000-4000-8000-000000000106",
        name: "固定工资",
        parent_id: "00000000-0000-4000-8000-000000000105",
        sort_order: 10,
        type: "income" as const,
      },
    ],
    created_at: "2026-01-01T00:00:00.000Z",
    icon_name: "income",
    id: "00000000-0000-4000-8000-000000000105",
    name: "工资",
    parent_id: null,
    sort_order: 10,
    type: "income" as const,
  },
];

const meta = {
  title: "Organisms/Categories/CategoryList",
  component: CategoryListWithToolbar,
  decorators: [
    (Story) => (
      <ConfirmDialogProvider>
        <Story />
      </ConfirmDialogProvider>
    ),
  ],
  args: {
    archiveCategoryAction: async () => {},
    categories,
    ledgerId: "story-ledger",
    loadRecordCountsAction: async () => ({ recordCounts: {} }),
    mergeCategoryAction: async () => {},
    moveCategoryAction: async () => ({}),
    onMoveFeedback: () => {},
    onReorderError: () => {},
    reorderCategoryAction: async () => ({}),
    updateCategoryAction: async () => {},
  },
} satisfies Meta<typeof CategoryListWithToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "分类管理列表",
};

export const ManyChildren: Story = {
  name: "展开后小分类一行一行排列",
  args: {
    categories: [
      {
        ...categories[0],
        children: [
          "早餐",
          "午餐",
          "晚餐",
          "咖啡",
          "水果",
          "零食",
          "外食",
          "其他餐饮",
        ].map((name, index) => ({
          ...categories[0].children[0],
          id: `food-${index}`,
          name,
          sort_order: index,
        })),
      },
      ...categories.slice(1),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "展开餐饮" }));
  },
};

export const ChildSearch: Story = {
  name: "搜索时平铺命中的小分类",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByRole("searchbox", { name: "搜索支出分类" }),
      "外食",
    );
    await expect(canvas.getByText("外食")).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: /^(展开|收起)餐饮$/ }),
    ).not.toBeInTheDocument();
    await expect(canvas.queryByText("早餐")).not.toBeInTheDocument();
  },
};

export const ReadOnly: Story = {
  name: "只读列表",
  args: { canManageCategories: false },
};

export const Empty: Story = {
  name: "空状态",
  args: { categories: [] },
};

export const DragSorting: Story = {
  name: "拖动临时收起，松手恢复展开",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "展开餐饮" }));
    await expect(
      canvas.getByRole("button", { name: "调整外食排序" }),
    ).toBeEnabled();
  },
  parameters: {
    docs: {
      description: {
        story:
          "拖动大分类时临时收起全部小分类，松手或按 Escape 后恢复原展开状态。小分类可在大分类内排序，也可拖到同类型的其他大分类下（收起的放到最后，展开的插到指定位置）；支持鼠标与触屏拖动。",
      },
    },
  },
};

export const Collapsed: Story = {
  name: "大分类全部折叠",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "展开餐饮" }),
    ).toBeVisible();
    await expect(canvas.queryByText("外食")).not.toBeInTheDocument();
  },
};

export const NoSearchResults: Story = {
  name: "搜索无结果",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByRole("searchbox", { name: "搜索支出分类" }),
      "不存在",
    );
    await expect(canvas.getByText("无搜索结果")).toBeVisible();
  },
};

export const SearchRestoresGroups: Story = {
  name: "清空搜索恢复分组与拖动排序",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const search = canvas.getByRole("searchbox", { name: "搜索支出分类" });
    await userEvent.type(search, "外食");
    await expect(
      canvas.queryByRole("button", { name: "调整外食排序" }),
    ).not.toBeInTheDocument();
    await userEvent.clear(search);
    await expect(
      canvas.getByRole("button", { name: "展开餐饮" }),
    ).toBeEnabled();
    await expect(
      canvas.getByRole("button", { name: "调整餐饮排序" }),
    ).toBeEnabled();
  },
};

export const DialogButtons: Story = {
  name: "弹窗等宽按钮与归档样式",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "编辑餐饮" }),
    );
    const dialog = within(
      await within(canvasElement.ownerDocument.body).findByRole("dialog"),
    );
    const cancel = dialog.getByRole("button", { name: "取消" });
    const submit = dialog.getByRole("button", { name: "保存" });
    await expect(cancel.getBoundingClientRect().width).toBeCloseTo(
      submit.getBoundingClientRect().width,
      0,
    );
    await expect(cancel.getBoundingClientRect().top).toBe(
      submit.getBoundingClientRect().top,
    );
    const archive = dialog.getByRole("button", { name: "删除该分类" });
    await expect(archive.getBoundingClientRect().bottom).toBeLessThan(
      cancel.getBoundingClientRect().top,
    );
  },
};

const systemExpenseChild = (
  systemKey: "consumption_tax" | "discount" | "transfer_fee",
  name: string,
  iconName: string,
  index: number,
) => ({
  created_at: "2026-01-01T00:00:00.000Z",
  icon_name: iconName,
  id: `00000000-0000-4000-8000-00000000031${index}`,
  name,
  parent_id: "00000000-0000-4000-8000-000000000301",
  sort_order: index * 10,
  system_key: systemKey,
  type: "expense" as const,
});

export const SystemExpense: Story = {
  name: "系统分类：税费、优惠抵扣、手续费，固定在最后（#835）",
  args: {
    categories: [
      ...categories,
      {
        children: [
          systemExpenseChild("consumption_tax", "税费", "tax", 1),
          systemExpenseChild("discount", "优惠抵扣", "coupon", 2),
          systemExpenseChild("transfer_fee", "手续费", "transfer-fee", 3),
        ],
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "bill",
        id: "00000000-0000-4000-8000-000000000301",
        name: "系统分类",
        parent_id: null,
        sort_order: 99999,
        system_key: "system_expense" as const,
        type: "expense" as const,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "展开系统分类" }));
    await expect(canvas.getByText("优惠抵扣")).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "调整系统分类排序" }),
    ).not.toBeInTheDocument();
  },
};

export const SystemIncome: Story = {
  name: "系统分类：特殊收入、退款、报销",
  args: {
    categories: [
      ...categories,
      {
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "expense",
        id: "00000000-0000-4000-8000-000000000201",
        name: "特殊收入",
        parent_id: null,
        sort_order: 30,
        system_key: "special_income" as const,
        type: "income" as const,
        children: [
          {
            created_at: "2026-01-01T00:00:00.000Z",
            icon_name: "cash",
            id: "00000000-0000-4000-8000-000000000202",
            name: "退款",
            parent_id: "00000000-0000-4000-8000-000000000201",
            sort_order: 10,
            system_key: "refund" as const,
            type: "income" as const,
          },
          {
            created_at: "2026-01-01T00:00:00.000Z",
            icon_name: "reimbursement",
            id: "00000000-0000-4000-8000-000000000203",
            name: "报销",
            parent_id: "00000000-0000-4000-8000-000000000201",
            sort_order: 20,
            system_key: "reimbursement" as const,
            type: "income" as const,
          },
        ],
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "收入" }));
    await userEvent.click(canvas.getByRole("button", { name: "展开特殊收入" }));
    await expect(canvas.getByText("退款")).toBeVisible();
    await expect(canvas.getByText("报销")).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "编辑退款" }),
    ).not.toBeInTheDocument();
  },
};
