import { setupGuardHistoryMock } from "test/mockGuardHistory";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
setupGuardHistoryMock();
vi.mock("next/navigation", () => import("test/mocks/navigation"));
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CategoriesTemplate } from "./Categories";

const baseProps = {
  archiveCategoryAction: vi.fn(async () => {}),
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
  cleanup();
});

describe("CategoriesTemplate", () => {
  it("显示分类管理标题、固定副标题和返回设置链接", () => {
    const { container } = render(<CategoriesTemplate {...baseProps} />, {
      wrapper: ConfirmDialogTestProviders,
    });

    expect(
      within(container).getByRole("heading", { name: "分类管理" }),
    ).toBeInTheDocument();
    expect(
      within(container).getByText("管理收入和支出分类"),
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
