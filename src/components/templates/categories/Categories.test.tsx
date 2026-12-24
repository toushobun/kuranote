import { setupGuardHistoryMock } from "test/mockGuardHistory";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
setupGuardHistoryMock();
vi.mock("next/navigation", () => import("test/mocks/navigation"));
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CategoriesTemplate } from "./Categories";

const baseProps = {
  archiveCategoryAction: vi.fn(async () => {}),
  ledgerId: "ledger-1",
  categories: [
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
  ],
  createCategoryAction: vi.fn(async () => {}),
  onReorderError: vi.fn(),
  parentOptions: [
    {
      id: "00000000-0000-4000-8000-000000000101",
      name: "餐饮",
      type: "expense" as const,
    },
  ],
  loadRecordCountsAction: vi.fn(async () => ({ recordCounts: {} })),
  mergeCategoryAction: vi.fn(async () => {}),
  moveCategoryAction: vi.fn(async () => ({})),
  onMoveFeedback: vi.fn(),
  reorderCategoryAction: vi.fn(async () => ({})),
  updateCategoryAction: vi.fn(async () => {}),
};

afterEach(() => {
  // 分组展开状态记在 sessionStorage，测试之间不能互相影响。
  sessionStorage.clear();
  cleanup();
});

describe("CategoriesTemplate", () => {
  it("显示分类管理标题和返回设置链接", () => {
    const { container } = render(<CategoriesTemplate {...baseProps} />, {
      wrapper: ConfirmDialogTestProviders,
    });

    expect(
      within(container).getByRole("heading", { name: "分类管理" }),
    ).toBeInTheDocument();
    expect(
      within(container).getByRole("link", { name: "返回设置" }),
    ).toHaveAttribute("href", "/settings");
  });

  it("显示新增入口和默认折叠的分类列表", () => {
    const { container } = render(<CategoriesTemplate {...baseProps} />, {
      wrapper: ConfirmDialogTestProviders,
    });
    const canvas = within(container);

    expect(
      canvas.getByRole("button", { name: "新增分类" }),
    ).toBeInTheDocument();
    expect(canvas.getByText("餐饮")).toBeInTheDocument();
    expect(canvas.queryByText("外食")).toBeNull();

    fireEvent.click(canvas.getByRole("button", { name: "展开餐饮" }));

    expect(canvas.getByText("外食")).toBeInTheDocument();
  });
});

describe("CategoriesTemplate 多选删除（#1327）", () => {
  it("搜索框右边点「选择」，展开后勾选小分类删除并提示结果", async () => {
    const deleteCategoriesAction = vi.fn().mockResolvedValue({
      summary: { deletedCount: 1, skippedCount: 0 },
    });
    render(
      <CategoriesTemplate
        {...baseProps}
        deleteCategoriesAction={deleteCategoriesAction}
      />,
      { wrapper: ConfirmDialogTestProviders },
    );

    fireEvent.click(screen.getByRole("button", { name: "选择" }));
    expect(
      screen.getByRole("heading", { name: "已选 0 个小分类" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "编辑餐饮" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /餐饮/ }));
    fireEvent.click(await screen.findByRole("checkbox", { name: /外食/ }));
    fireEvent.click(screen.getByRole("button", { name: "删除 1 个小分类" }));
    fireEvent.click(await screen.findByRole("button", { name: "删除" }));

    await waitFor(() =>
      expect(deleteCategoriesAction).toHaveBeenCalledWith([
        "00000000-0000-4000-8000-000000000102",
      ]),
    );
    expect(await screen.findByText("已删除 1 个小分类")).toBeInTheDocument();
  });

  it("没有删除入口时不显示「选择」", () => {
    render(<CategoriesTemplate {...baseProps} />, {
      wrapper: ConfirmDialogTestProviders,
    });

    expect(
      screen.queryByRole("button", { name: "选择" }),
    ).not.toBeInTheDocument();
  });
});
