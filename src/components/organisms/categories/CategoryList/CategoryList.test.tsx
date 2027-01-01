import { backFromGuard, setupGuardHistoryMock } from "test/mockGuardHistory";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
setupGuardHistoryMock();
vi.mock("next/navigation", () => import("test/mocks/navigation"));
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { afterEach, describe, expect, it, vi } from "vitest";

import { translate } from "i18n/translate";
import { categoryErrorCodes, categoryErrorMessages } from "internal/category";
import {
  cancelSortable,
  dragSortable,
  dropSortable,
  mockSortableRects,
} from "test/sortable";
import { designTokens, theme } from "theme/theme";
import { expectFirstVisibleStackChildHasNoTopMargin } from "test/formStackSpacing";

import { findKuraItemIcon } from "test/kuraItemIcon";

import { CategoryList } from "./CategoryList";
import {
  CategoryListToolbar,
  useCategoryListFilters,
} from "./CategoryListToolbar";
import { toParentDropId } from "./categoryTreeOrder";

const expenseRootId = "00000000-0000-4000-8000-000000000101";
const expenseSecondRootId = "00000000-0000-4000-8000-000000000102";
const expenseChildId = "00000000-0000-4000-8000-000000000103";
const incomeRootId = "00000000-0000-4000-8000-000000000104";

const categories = [
  {
    children: [
      {
        created_at: "2026-01-01T00:00:00.000Z",
        icon_name: "noodles",
        id: expenseChildId,
        name: "外食",
        parent_id: expenseRootId,
        sort_order: 10,
        type: "expense" as const,
      },
    ],
    created_at: "2026-01-01T00:00:00.000Z",
    icon_name: "dining",
    id: expenseRootId,
    name: "餐饮",
    parent_id: null,
    sort_order: 10,
    type: "expense" as const,
  },
  {
    children: [],
    created_at: "2026-01-01T00:00:00.000Z",
    icon_name: "supermarket",
    id: expenseSecondRootId,
    name: "日常购物",
    parent_id: null,
    sort_order: 20,
    type: "expense" as const,
  },
  {
    children: [],
    created_at: "2026-01-01T00:00:00.000Z",
    icon_name: "income",
    id: incomeRootId,
    name: "工资",
    parent_id: null,
    sort_order: 10,
    type: "income" as const,
  },
];

function expandFirstCategoryIfNeeded(expandFirst: boolean) {
  if (!expandFirst) return;
  const toggle = screen.queryByRole("button", { name: "展开餐饮" });
  if (toggle) fireEvent.click(toggle);
}

type ListProps = Omit<Parameters<typeof CategoryList>[0], "filters">;

/** 页面上支出/收入与搜索框在顶部固定的一排里，测试里一起渲染。 */
function CategoryListWithToolbar(props: ListProps) {
  const filters = useCategoryListFilters();
  return (
    <>
      <CategoryListToolbar filters={filters} />
      <CategoryList {...props} filters={filters} />
    </>
  );
}

function defaultListProps(): ListProps {
  return {
    archiveCategoryAction: vi.fn(async () => {}),
    categories,
    ledgerId: "ledger-1",
    loadRecordCountsAction: vi.fn(async () => ({ recordCounts: {} })),
    mergeCategoryAction: vi.fn(async () => {}),
    moveCategoryAction: vi.fn(async () => ({})),
    onMoveFeedback: vi.fn(),
    onReorderError: vi.fn(),
    reorderCategoryAction: vi.fn(async () => ({})),
    updateCategoryAction: vi.fn(async () => {}),
  };
}

function renderList(overrides: Partial<ListProps> = {}, expandFirst = true) {
  const result = render(
    <ConfirmDialogTestProviders>
      <CategoryListWithToolbar {...defaultListProps()} {...overrides} />
    </ConfirmDialogTestProviders>,
  );

  expandFirstCategoryIfNeeded(expandFirst);

  return result;
}

function renderListWithTheme(
  overrides: Partial<ListProps> = {},
  expandFirst = true,
) {
  const result = render(
    <ThemeProvider theme={theme}>
      <ConfirmDialogTestProviders>
        <CategoryListWithToolbar {...defaultListProps()} {...overrides} />
      </ConfirmDialogTestProviders>
    </ThemeProvider>,
  );

  expandFirstCategoryIfNeeded(expandFirst);

  return result;
}

async function selectCoffeeIcon() {
  fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
  const picker = screen.getByRole("dialog", { name: "选择图标" });
  fireEvent.click(within(picker).getByRole("button", { name: "选择咖啡图标" }));
  fireEvent.click(within(picker).getByRole("button", { name: "确定" }));
  await waitFor(() => expect(picker).not.toBeInTheDocument());
}

async function openArchiveConfirm(archive: HTMLElement) {
  fireEvent.click(archive);
  return screen.findByRole("dialog", { name: "删除该分类？" });
}

afterEach(() => {
  // 分组展开状态记在 sessionStorage，测试之间不能互相影响。
  sessionStorage.clear();
  cleanup();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute("data-user-theme");
});

describe("CategoryList", () => {
  it("分类更新未完成时显示保存中并阻止重复提交", () => {
    const updateCategoryAction = vi.fn(async () => {});
    renderList({ updateCategoryAction, updatePending: true });
    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    const save = screen.getByRole("button", { name: "保存中…" });
    expect(save).toBeDisabled();
    expect(save).toHaveAttribute("aria-busy", "true");
    fireEvent.click(save);
    expect(updateCategoryAction).not.toHaveBeenCalled();
  });

  it("编辑小分类并确认新图标后提交完整表单", async () => {
    const updateCategoryAction = vi.fn<(data: FormData) => Promise<void>>(
      async () => {},
    );
    const archiveCategoryAction = vi.fn(async () => {});
    renderList({ updateCategoryAction, archiveCategoryAction });
    fireEvent.click(screen.getByRole("button", { name: "编辑外食" }));
    fireEvent.change(screen.getByRole("textbox", { name: "分类名称" }), {
      target: { value: "新的外食" },
    });
    await selectCoffeeIcon();
    expect(updateCategoryAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(updateCategoryAction).toHaveBeenCalledOnce());
    const data = updateCategoryAction.mock.calls[0][0];
    expect(data.get("categoryId")).toBe(expenseChildId);
    expect(data.get("name")).toBe("新的外食");
    expect(data.get("iconName")).toBe("coffee");
    expect(archiveCategoryAction).not.toHaveBeenCalled();
  });

  it("编辑内容有改动时取消需要确认，继续编辑保留内容，放弃后才关闭", async () => {
    renderList();
    fireEvent.click(screen.getByRole("button", { name: "编辑外食" }));
    fireEvent.change(screen.getByRole("textbox", { name: "分类名称" }), {
      target: { value: "新的外食" },
    });
    await selectCoffeeIcon();

    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    const confirmDialog = await screen.findByRole("dialog", {
      name: "尚未保存",
    });
    expect(
      within(confirmDialog).getByText("修正的内容尚未保存，是否保存？"),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("新的外食")).toBeInTheDocument();
    expect(screen.getByLabelText("当前分类图标：咖啡")).toBeInTheDocument();

    fireEvent.click(
      within(confirmDialog).getByRole("button", { name: "继续编辑" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "尚未保存" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("heading", { name: "编辑分类" }),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("新的外食")).toBeInTheDocument();
    expect(screen.getByLabelText("当前分类图标：咖啡")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    const secondConfirmDialog = await screen.findByRole("dialog", {
      name: "尚未保存",
    });
    fireEvent.click(
      within(secondConfirmDialog).getByRole("button", { name: "放弃修改" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "编辑分类" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("编辑内容没有改动时取消直接关闭且不显示确认", async () => {
    renderList();
    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));

    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
    expect(screen.getByRole("textbox", { name: "分类名称" })).toHaveValue(
      "餐饮",
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "编辑分类" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("收支切换位于搜索框之前，搜索时平铺命中的小分类，无匹配时显示搜索提示", () => {
    renderList();
    const search = screen.getByRole("searchbox", { name: "搜索支出分类" });
    expect(search).toHaveAttribute("placeholder", "搜索支出分类");
    expect(
      search.compareDocumentPosition(
        screen.getByRole("group", { name: "分类类型" }),
      ) & Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
    fireEvent.change(search, { target: { value: "外" } });
    const results = screen.getByTestId("category-search-results");
    expect(within(results).getByText("外食")).toBeInTheDocument();
    // 小字写所属大分类，不再显示分组卡片。
    expect(within(results).getByText("餐饮")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^(展开|收起)/ })).toBeNull();
    expect(screen.queryByText("日常购物")).toBeNull();
    fireEvent.change(search, { target: { value: "不存在" } });
    expect(screen.getByText("无搜索结果")).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "" } });
    expect(screen.getByText("日常购物")).toBeInTheDocument();
    expect(screen.getByText("外食")).toBeInTheDocument();
  });

  it("大分类名称命中时列出它的全部小分类", () => {
    renderList({
      categories: [
        {
          ...categories[0],
          children: [
            categories[0].children[0],
            { ...categories[0].children[0], id: "breakfast", name: "早餐" },
          ],
        },
        ...categories.slice(1),
      ],
    });
    fireEvent.change(screen.getByRole("searchbox", { name: "搜索支出分类" }), {
      target: { value: "餐饮" },
    });
    const results = screen.getByTestId("category-search-results");
    expect(within(results).getByText("外食")).toBeInTheDocument();
    expect(within(results).getByText("早餐")).toBeInTheDocument();
  });

  it("搜索结果没有拖动把手，点整行打开编辑", async () => {
    renderList();

    fireEvent.change(screen.getByRole("searchbox", { name: "搜索支出分类" }), {
      target: { value: "外食" },
    });
    expect(screen.queryByRole("button", { name: /^调整.+排序$/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "编辑外食" }));
    expect(
      await screen.findByRole("dialog", { name: "编辑分类" }),
    ).toBeInTheDocument();
  });

  it("展开状态按账本记在本次浏览里，重新进入时恢复", async () => {
    const { unmount } = renderList({}, false);
    fireEvent.click(screen.getByRole("button", { name: "展开日常购物" }));
    unmount();

    renderList({}, false);
    expect(
      await screen.findByRole("button", { name: "收起日常购物" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "展开餐饮" }),
    ).toBeInTheDocument();
  });

  it("大分类图标使用方圆角而不是被裸数字放大成整圆", () => {
    const { container } = renderListWithTheme();

    const icons = within(container).getAllByTestId("group-header-icon");
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      expect(getComputedStyle(icon).borderRadius).toBe(
        `${designTokens.radius.sm}px`,
      );
    }
  });

  it("大分类图标与账户卡片同为 38px", () => {
    const { container } = renderListWithTheme();

    for (const icon of within(container).getAllByTestId("group-header-icon")) {
      expect(getComputedStyle(icon).width).toBe("38px");
      expect(getComputedStyle(icon).height).toBe("38px");
    }
  });

  it("默认显示支出分类并折叠所有大分类", () => {
    renderList({}, false);

    expect(screen.getByRole("button", { name: "支出" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("餐饮")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "展开餐饮" })).toBeEnabled();
    expect(screen.queryByText("外食")).toBeNull();
    expect(screen.queryByText("工资")).toBeNull();
  });

  it("展开的小分类一行一行显示，与商家管理的商家行相同", () => {
    const { container } = renderListWithTheme();

    expect(screen.queryByText("2 个大分类 · 1 个小分类")).toBeNull();
    expect(
      container.querySelector(`[data-list-row-id="${expenseChildId}"]`),
    ).not.toBeNull();
    expect(
      findKuraItemIcon(
        container.querySelector(`[data-list-row-id="${expenseChildId}"]`)!,
        "noodles",
      ),
    ).toBeInTheDocument();
  });

  it("点击大分类名称（整行）即可展开，编辑按钮不会触发展开", async () => {
    renderList({}, false);

    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    // 编辑弹窗打开时页面其余部分对辅助技术隐藏，需包含隐藏元素查询
    expect(
      screen.getByRole("button", { hidden: true, name: "展开餐饮" }),
    ).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "编辑分类" })).toBeNull(),
    );

    fireEvent.click(screen.getByText("餐饮"));
    expect(screen.getByRole("button", { name: "收起餐饮" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByText("外食")).toBeInTheDocument();

    fireEvent.click(screen.getByText("餐饮"));
    expect(screen.getByRole("button", { name: "展开餐饮" })).toBeEnabled();
    await waitFor(() => expect(screen.queryByText("外食")).toBeNull());
  });

  it("不再显示无效的「已归档分类」说明卡片", () => {
    renderList();

    expect(screen.queryByText("已归档分类")).toBeNull();
  });

  it("点小分类整行进详情，铅笔打开编辑；大分类标题行有统计按钮", async () => {
    renderList();

    expect(
      screen.getByRole("link", { name: "外食的统计" }).getAttribute("href"),
    ).toMatch(/^\/categories\/[0-9a-f-]{36}(\?|$)/);
    expect(
      screen.getByRole("link", { name: "餐饮的统计" }).getAttribute("href"),
    ).toMatch(/^\/categories\/[0-9a-f-]{36}(\?|$)/);

    const pencil = screen.getByRole("button", { name: "编辑外食" });
    expect(pencil).toHaveClass("MuiIconButton-root");
    fireEvent.click(pencil);
    expect(
      await screen.findByRole("dialog", { name: "编辑分类" }),
    ).toBeInTheDocument();
  });

  it("展开空的大分类时保留没有小分类提示", () => {
    renderList();

    expect(screen.queryByText("还没有小分类")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "展开日常购物" }));
    expect(screen.getByText("还没有小分类")).toBeInTheDocument();
  });

  it("切换收入分类后显示收入列表", () => {
    renderList();

    fireEvent.click(screen.getByRole("button", { name: "收入" }));

    expect(screen.getByText("工资")).toBeInTheDocument();
    expect(screen.queryByText("餐饮")).toBeNull();
    expect(
      screen.getByRole("searchbox", { name: "搜索收入分类" }),
    ).toHaveAttribute("placeholder", "搜索收入分类");
  });

  it("大分类图标底色按收支方向着色", () => {
    renderList();

    const [expenseIcon] = screen.getAllByTestId("group-header-icon");
    expect(getComputedStyle(expenseIcon).backgroundColor).toBe(
      "var(--user-theme-negative-bg)",
    );

    fireEvent.click(screen.getByRole("button", { name: "收入" }));

    const [incomeIcon] = screen.getAllByTestId("group-header-icon");
    expect(getComputedStyle(incomeIcon).backgroundColor).toBe(
      "var(--user-theme-income-bg)",
    );
  });

  it("默认常驻显示大分类和小分类的编辑与拖拽手柄，没有模式开关", () => {
    renderList();
    for (const name of [
      "编辑餐饮",
      "编辑外食",
      "调整餐饮排序",
      "调整外食排序",
    ]) {
      expect(screen.getByRole("button", { name })).toBeEnabled();
    }
    expect(screen.queryByRole("button", { name: "管理排序" })).toBeNull();
    expect(screen.queryByRole("button", { name: "完成" })).toBeNull();
  });

  it("系统分类集中放在最后的「系统分类」下，没有编辑和拖动（#835）", () => {
    const systemRoot = {
      children: [],
      created_at: "2026-01-01T00:00:00.000Z",
      icon_name: "tax",
      id: "00000000-0000-4000-8000-000000000301",
      name: "税费",
      parent_id: null,
      sort_order: 5,
      system_key: "consumption_tax" as const,
      type: "expense" as const,
    };
    renderList({ categories: [systemRoot, ...categories] }, false);

    const section = screen.getByRole("heading", { name: "系统分类" });
    const food = screen.getByRole("button", { name: "展开餐饮" });
    const tax = screen.getByRole("button", { name: "展开税费" });
    expect(
      food.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      section.compareDocumentPosition(tax) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "编辑税费" })).toBeNull();
    expect(screen.queryByRole("button", { name: "调整税费排序" })).toBeNull();
    expect(
      screen.getByRole("link", { name: "税费的统计" }),
    ).toBeInTheDocument();
  });

  it("只读用户看不到编辑和排序手柄", () => {
    renderList({ canManageCategories: false });

    expect(screen.queryByRole("button", { name: /^调整.+排序$/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^编辑/ })).toBeNull();
  });

  it("编辑分类时显示名称与当前图标", () => {
    renderList();

    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    expectFirstVisibleStackChildHasNoTopMargin(
      document.getElementById("category-edit-form"),
    );

    expect(
      screen.getByRole("heading", { name: "编辑分类" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "分类名称" })).toHaveValue(
      "餐饮",
    );
    expect(screen.getByLabelText("当前分类图标：餐饮")).toBeInTheDocument();
  });

  it("归档操作先确认，取消不提交，确认后提交分类 ID", async () => {
    const archiveCategoryAction = vi.fn(async (data: FormData) => {
      void data;
    });
    renderListWithTheme({ archiveCategoryAction });
    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    const dialog = within(screen.getByRole("dialog", { name: "编辑分类" }));
    const archive = dialog.getByRole("button", { name: "删除该分类" });
    const cancel = dialog.getByRole("button", { name: "取消" });
    const save = dialog.getByRole("button", { name: "保存" });
    expect(cancel.parentElement).toBe(save.parentElement);
    expect(getComputedStyle(cancel.parentElement!).flexDirection).toBe("row");
    expect(getComputedStyle(cancel).width).toBe("100%");
    expect(getComputedStyle(save).width).toBe("100%");
    expect(archive.closest("form")?.nextElementSibling).toBe(
      cancel.parentElement,
    );
    expect(archive).toHaveClass("MuiButton-colorError");
    expect(archive.querySelector("svg")).not.toBeNull();
    expect(save).toHaveAttribute("form", "category-edit-form");

    const firstConfirm = await openArchiveConfirm(archive);
    expect(archiveCategoryAction).not.toHaveBeenCalled();
    expect(firstConfirm).toHaveAccessibleName("删除该分类？");
    fireEvent.click(within(firstConfirm).getByRole("button", { name: "取消" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "删除该分类？" }),
      ).not.toBeInTheDocument(),
    );
    expect(archiveCategoryAction).not.toHaveBeenCalled();

    const secondConfirm = await openArchiveConfirm(archive);
    fireEvent.click(
      within(secondConfirm).getByRole("button", { name: "删除" }),
    );
    await waitFor(() => expect(archiveCategoryAction).toHaveBeenCalledOnce());
    expect(archiveCategoryAction.mock.calls[0][0].get("categoryId")).toBe(
      expenseRootId,
    );
  });

  it("拖动大分类时提交同级分类顺序", async () => {
    const reorderCategoryAction = vi.fn(async (formData: FormData) => {
      void formData;
      return {};
    });
    const { container } = renderList({ reorderCategoryAction });

    const handle = screen.getByRole("button", { name: "调整餐饮排序" });
    mockSortableRects({ [expenseRootId]: 0, [expenseSecondRootId]: 100 });
    await dragSortable(handle, 20, 140);
    expect(screen.queryByText("外食")).not.toBeInTheDocument();
    expect(reorderCategoryAction).not.toHaveBeenCalled();
    expect(
      container
        .querySelector(`[data-sortable-id="${expenseSecondRootId}"]`)
        ?.getAttribute("style"),
    ).toContain("translate3d");
    await dropSortable();
    expect(screen.getByText("外食")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "展开日常购物" }),
    ).toBeInTheDocument();

    await waitFor(() => expect(reorderCategoryAction).toHaveBeenCalledOnce());
    const formData = reorderCategoryAction.mock.calls[0]?.[0];

    expect(formData?.get("categoryIds")).toBe(
      JSON.stringify([expenseSecondRootId, expenseRootId]),
    );
    expect(formData?.get("parentId")).toBe("");
    expect(formData?.get("type")).toBe("expense");
  });

  it.each(["Escape", "pointercancel"] as const)(
    "取消大分类拖动（%s）后恢复展开状态且不提交",
    async (cancel) => {
      const reorderCategoryAction = vi.fn(async () => ({}));
      renderList({ reorderCategoryAction });

      mockSortableRects({ [expenseRootId]: 0, [expenseSecondRootId]: 100 });
      await dragSortable(
        screen.getByRole("button", { name: "调整餐饮排序" }),
        20,
        140,
      );
      expect(screen.queryByText("外食")).not.toBeInTheDocument();
      await cancelSortable(cancel);
      expect(screen.getByText("外食")).toBeInTheDocument();
      expect(reorderCategoryAction).not.toHaveBeenCalled();
    },
  );

  it("触屏拖动小分类只提交同一大分类下的新顺序", async () => {
    const reorderCategoryAction = vi.fn(async (data: FormData) => {
      void data;
      return {};
    });
    const secondChildId = "child-2";
    renderList({
      reorderCategoryAction,
      categories: [
        {
          ...categories[0],
          children: [
            ...categories[0].children,
            { ...categories[0].children[0], id: secondChildId, name: "早餐" },
          ],
        },
        ...categories.slice(1),
      ],
    });

    mockSortableRects({
      [expenseRootId]: 0,
      [toParentDropId(expenseRootId)]: { height: 300, top: 0 },
      [expenseChildId]: 100,
      [secondChildId]: 200,
      [expenseSecondRootId]: 300,
    });
    await dragSortable(
      screen.getByRole("button", { name: "调整外食排序" }),
      120,
      240,
      "touch",
    );
    expect(screen.getByText("早餐")).toBeInTheDocument();
    expect(reorderCategoryAction).not.toHaveBeenCalled();
    await dropSortable();
    await waitFor(() => expect(reorderCategoryAction).toHaveBeenCalledOnce());
    const data = reorderCategoryAction.mock.calls[0][0];
    expect(data.get("categoryIds")).toBe(
      JSON.stringify([secondChildId, expenseChildId]),
    );
    expect(data.get("parentId")).toBe(expenseRootId);
    expect(data.get("type")).toBe("expense");
  });

  it("小分类拖到收起的大分类上时提示并移到它的最后", async () => {
    const reorderCategoryAction = vi.fn(async () => ({}));
    const moveCategoryAction = vi.fn(async (data: FormData) => {
      void data;
      return {};
    });
    const onMoveFeedback = vi.fn();
    renderList({ moveCategoryAction, onMoveFeedback, reorderCategoryAction });

    mockSortableRects({
      [expenseRootId]: 0,
      [toParentDropId(expenseRootId)]: { height: 200, top: 0 },
      [expenseChildId]: 100,
      [expenseSecondRootId]: 300,
      [toParentDropId(expenseSecondRootId)]: 300,
    });
    await dragSortable(
      screen.getByRole("button", { name: "调整外食排序" }),
      120,
      340,
    );
    expect(
      await screen.findByText(
        translate("category.move.dropHint", { parentName: "日常购物" }),
      ),
    ).toBeInTheDocument();
    await dropSortable();

    await waitFor(() => expect(moveCategoryAction).toHaveBeenCalledOnce());
    const data = moveCategoryAction.mock.calls[0][0];
    expect(data.get("categoryId")).toBe(expenseChildId);
    expect(data.get("parentId")).toBe(expenseSecondRootId);
    expect(data.get("categoryIds")).toBe(JSON.stringify([expenseChildId]));
    expect(reorderCategoryAction).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(onMoveFeedback).toHaveBeenCalledWith({
        success: translate("category.move.moved", {
          name: "外食",
          parentName: "日常购物",
        }),
      }),
    );
    expect(
      screen.getByRole("button", { name: "展开日常购物" }),
    ).toBeInTheDocument();
  });

  it("移动失败时恢复原位置并上抛失败原因", async () => {
    const failure = {
      error: categoryErrorMessages[categoryErrorCodes.nameConflict],
      errorKey: "move-error-1",
    };
    const onMoveFeedback = vi.fn();
    renderList({
      moveCategoryAction: vi.fn(async () => failure),
      onMoveFeedback,
    });

    mockSortableRects({
      [expenseRootId]: 0,
      [toParentDropId(expenseRootId)]: { height: 200, top: 0 },
      [expenseChildId]: 100,
      [expenseSecondRootId]: 300,
      [toParentDropId(expenseSecondRootId)]: 300,
    });
    await dragSortable(
      screen.getByRole("button", { name: "调整外食排序" }),
      120,
      340,
    );
    await dropSortable();

    await waitFor(() => expect(onMoveFeedback).toHaveBeenCalledWith(failure));
    expect(screen.getByText("外食")).toBeInTheDocument();
  });

  it("编辑小分类时显示合并入口，大分类没有", async () => {
    renderList();
    fireEvent.click(screen.getByRole("button", { name: "编辑外食" }));
    expect(
      await screen.findByRole("button", { name: "合并到其他小分类" }),
    ).toBeInTheDocument();
    cleanup();

    renderList();
    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    await screen.findByRole("dialog", { name: "编辑分类" });
    expect(
      screen.queryByRole("button", { name: "合并到其他小分类" }),
    ).toBeNull();
  });

  it("非主键按下排序按钮时不启动拖动", () => {
    const reorderCategoryAction = vi.fn(async () => ({}));
    renderList({ reorderCategoryAction });

    const handle = screen.getByRole("button", { name: "调整餐饮排序" });

    fireEvent.pointerDown(handle, { button: 2, pointerId: 1 });
    fireEvent.pointerUp(handle, { button: 2, pointerId: 1 });

    expect(reorderCategoryAction).not.toHaveBeenCalled();
  });

  it("排序失败时恢复页面状态并上抛统一错误状态", async () => {
    const onReorderError = vi.fn();
    const reorderCategoryAction = vi.fn(async () => ({
      error: categoryErrorMessages[categoryErrorCodes.reorderFailed],
      errorKey: "reorder-error-1",
    }));
    renderList({ onReorderError, reorderCategoryAction });

    const handle = screen.getByRole("button", { name: "调整餐饮排序" });

    mockSortableRects({ [expenseRootId]: 0, [expenseSecondRootId]: 100 });
    await dragSortable(handle, 20, 140);
    await dropSortable();

    await waitFor(() =>
      expect(onReorderError).toHaveBeenCalledWith({
        error: categoryErrorMessages[categoryErrorCodes.reorderFailed],
        errorKey: "reorder-error-1",
      }),
    );
    expect(screen.getByText("外食")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("没有分类时显示空状态", () => {
    const { container } = renderList({ categories: [] });

    expect(within(container).getByText("还没有分类")).toBeInTheDocument();
  });
});

describe("分类编辑抽屉后退", () => {
  it("干净抽屉后退只关抽屉，前进不重新打开", async () => {
    renderList();
    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    await backFromGuard();
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "编辑分类" })).toBeNull(),
    );
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
    expect(window.history.back).toHaveBeenCalledOnce();
    window.history.forward();
    await waitFor(() =>
      expect(window.history.state?.kuranoteUnsavedChanges?.position).toBe(
        "base",
      ),
    );
    expect(screen.queryByRole("dialog", { name: "编辑分类" })).toBeNull();
  });
  it("修改后后退可从公共确认保存到分类表单", async () => {
    const updateCategoryAction = vi.fn(async () => {});
    renderList({ updateCategoryAction });
    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    fireEvent.change(screen.getByRole("textbox", { name: /分类名称/ }), {
      target: { value: "新分类" },
    });
    await backFromGuard();
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "尚未保存" })).getByRole(
        "button",
        { name: "保存并退出" },
      ),
    );
    await waitFor(() => expect(updateCategoryAction).toHaveBeenCalledOnce());
    expect(window.history.back).toHaveBeenCalledOnce();
  });
  it("同步 dispatch 提交期间不移除再恢复哨兵", async () => {
    const updateCategoryAction = vi.fn(() => {});
    renderList({ updateCategoryAction });
    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    fireEvent.change(screen.getByRole("textbox", { name: /分类名称/ }), {
      target: { value: "新的分类" },
    });
    await waitFor(() =>
      expect(window.history.state?.kuranoteUnsavedChanges?.position).toBe(
        "sentinel",
      ),
    );
    const go = vi.mocked(window.history.go);
    go.mockClear();
    await act(async () => {
      fireEvent.submit(document.getElementById("category-edit-form")!);
    });
    expect(updateCategoryAction).toHaveBeenCalledOnce();
    expect(go).not.toHaveBeenCalled();
    expect(window.history.state?.kuranoteUnsavedChanges?.position).toBe(
      "sentinel",
    );
  });
});
