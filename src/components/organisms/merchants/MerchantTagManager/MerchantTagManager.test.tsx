import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { merchantErrorCodes, merchantErrorMessages } from "internal/merchant";
import { dragSortable, dropSortable, mockSortableRects } from "test/sortable";
import { expectFirstVisibleStackChildHasNoTopMargin } from "test/formStackSpacing";
import { designTokens } from "theme/theme";

import { MerchantTagManager } from "./MerchantTagManager";
import { findKuraItemIcon } from "test/kuraItemIcon";

const tags = [
  {
    icon: "supermarket",
    id: "tag-1",
    merchant_count: 2,
    name: "超市",
    sort_order: 0,
  },
  {
    icon: "parcel",
    id: "tag-2",
    merchant_count: 1,
    name: "电商",
    sort_order: 1,
  },
];
const action = vi.fn(async () => ({}));

afterEach(() => vi.restoreAllMocks());

describe("MerchantTagManager", () => {
  it("触屏拖动标签时实时让位，松手后提交排序", async () => {
    const reorderAction = vi.fn(async (data: FormData) => {
      void data;
      return {};
    });
    const { container } = render(
      <MerchantTagManager
        active
        archiveAction={action}
        createAction={action}
        mode="management"
        reorderAction={reorderAction}
        tags={tags}
        updateAction={action}
      />,
    );
    mockSortableRects({ "tag-1": 0, "tag-2": 100 });
    const handle = screen.getByRole("button", { name: "调整超市排序" });
    await dragSortable(handle, 20, 140, "touch");
    expect(
      container
        .querySelector('[data-sortable-id="tag-2"]')
        ?.getAttribute("style"),
    ).toContain("-100px");
    expect(reorderAction).not.toHaveBeenCalled();
    await dropSortable();
    await waitFor(() => expect(reorderAction).toHaveBeenCalledOnce());
    expect(reorderAction.mock.calls[0][0].get("tagIds")).toBe(
      JSON.stringify(["tag-2", "tag-1"]),
    );
  });

  it("标签徽标保留关键词并切换筛选", () => {
    render(<MerchantTagManager keyword="Life" tags={tags} />);
    expect(screen.getByRole("link", { name: /超市/ })).toHaveAttribute(
      "href",
      "/merchants?q=Life&tagId=tag-1",
    );
  });

  it("以横向单行列表显示分类筛选并标记选中态", () => {
    render(<MerchantTagManager keyword="" selectedTagId="tag-1" tags={tags} />);

    expect(screen.queryByText("商家标签")).not.toBeInTheDocument();
    expect(
      screen.queryByText("按标签快速筛选常用商家"),
    ).not.toBeInTheDocument();
    const filterList = screen.getByTestId("merchant-tag-filter-list");
    expect(filterList).toHaveStyle({
      flexWrap: "nowrap",
      overflowX: "auto",
      paddingLeft: "8px",
      paddingRight: "8px",
    });
    expect(filterList).toHaveStyle({ scrollbarWidth: "none" });
    const selectedTag = screen.getByRole("link", { name: /超市/ });
    expect(selectedTag).toHaveAttribute("aria-current", "page");
    expect(selectedTag).toHaveStyle({
      borderRadius: `${designTokens.radius.item}px`,
    });
    expect(
      screen.queryByRole("button", { name: "新增分类" }),
    ).not.toBeInTheDocument();
  });

  it("仅在用户横向滚动期间显示滚动条", () => {
    vi.useFakeTimers();
    try {
      render(<MerchantTagManager keyword="" tags={tags} />);
      const filterList = screen.getByTestId("merchant-tag-filter-list");

      fireEvent.scroll(filterList);
      expect(filterList).toHaveStyle({ scrollbarWidth: "none" });

      fireEvent.touchMove(filterList);
      expect(filterList).toHaveStyle({ scrollbarWidth: "thin" });

      fireEvent.scroll(filterList);
      act(() => vi.advanceTimersByTime(300));
      expect(filterList).toHaveStyle({ scrollbarWidth: "none" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("管理行显示分类数量、编辑入口与排序入口，不显示序号列", () => {
    const { container } = render(
      <MerchantTagManager
        active
        archiveAction={action}
        createAction={action}
        mode="management"
        reorderAction={async () => ({})}
        tags={tags}
        updateAction={action}
      />,
    );

    const row = container.querySelector('[data-merchant-tag-row-id="tag-1"]');
    expect(row).not.toBeNull();
    expect(row).toHaveStyle({ paddingLeft: "12px", paddingRight: "12px" });
    expect(
      findKuraItemIcon(row as HTMLElement, "supermarket"),
    ).toBeInTheDocument();
    expect(row).toHaveTextContent("超市2编辑");
    expect(row).not.toHaveTextContent("2 个商家");
    const countBadge = within(row as HTMLElement).getByRole("img", {
      name: "2 个商家",
    });
    expect(countBadge).not.toHaveAttribute("aria-hidden");
    expect(countBadge).toHaveStyle({
      backgroundColor: "var(--user-theme-icon-badge-bg)",
      borderRadius: `${designTokens.radius.sm}px`,
      color: "var(--user-theme-icon-badge-color)",
      height: "24px",
      minWidth: "24px",
    });
    expect(
      findKuraItemIcon(row as HTMLElement, "supermarket")?.parentElement,
    ).toHaveStyle({
      borderRadius: `${designTokens.radius.sm}px`,
    });
    expect(
      screen.getByRole("button", { name: "编辑超市" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "调整超市排序" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("merchant-tag-management-list")).toHaveStyle({
      gap: "8px",
    });
    expect(screen.getByRole("button", { name: "新增分类" })).toHaveStyle({
      marginTop: "12px",
    });
  });

  it("在管理模式打开新增与编辑弹窗", async () => {
    render(
      <MerchantTagManager
        active
        archiveAction={action}
        createAction={action}
        mode="management"
        reorderAction={async () => ({})}
        tags={tags}
        updateAction={action}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "新增分类" }));
    expect(
      screen.getByRole("heading", { name: "新增分类" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "分类名称" })).toHaveAttribute(
      "maxlength",
      "100",
    );
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "新增分类" }),
      ).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: "编辑超市" }));
    expectFirstVisibleStackChildHasNoTopMargin(
      document.getElementById("merchant-tag-edit-form"),
    );
    expect(
      screen.getByRole("heading", { name: "编辑分类" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "分类名称" })).toHaveAttribute(
      "maxlength",
      "100",
    );
    expect(
      screen.getByRole("button", { name: "归档分类" }),
    ).toBeInTheDocument();
  });

  it("新增失败时保留对话框和用户输入", async () => {
    let resolveCreate:
      | ((state: { error: string; errorKey: string }) => void)
      | null = null;
    const createAction = vi.fn(
      async () =>
        new Promise<{ error: string; errorKey: string }>((resolve) => {
          resolveCreate = resolve;
        }),
    );
    render(
      <MerchantTagManager
        active
        archiveAction={action}
        createAction={createAction}
        mode="management"
        reorderAction={async () => ({})}
        tags={tags}
        updateAction={action}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "新增分类" }));
    fireEvent.change(document.querySelector('input[name="name"]')!, {
      target: { value: "重复标签" },
    });
    fireEvent.click(screen.getByRole("button", { name: "选择图标" }));
    fireEvent.click(screen.getByRole("button", { name: "选择电商图标" }));
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "选择图标" }),
      ).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: "新增" }));
    await waitFor(() => expect(createAction).toHaveBeenCalledOnce());

    await act(async () => {
      resolveCreate?.({ error: "分类名称重复。", errorKey: "failure-1" });
    });

    expect(
      screen.getByRole("heading", { name: "新增分类" }),
    ).toBeInTheDocument();
    expect(document.querySelector('input[name="name"]')).toHaveValue(
      "重复标签",
    );
    expect(document.querySelector('input[name="icon"]')).toHaveValue("parcel");
    expect(screen.getByText("分类新增失败")).toBeInTheDocument();
  });

  it("编辑失败时保留对话框和用户输入", async () => {
    let resolveUpdate:
      | ((state: { error: string; errorKey: string }) => void)
      | null = null;
    const updateAction = vi.fn(
      async () =>
        new Promise<{ error: string; errorKey: string }>((resolve) => {
          resolveUpdate = resolve;
        }),
    );
    render(
      <MerchantTagManager
        active
        archiveAction={action}
        createAction={action}
        mode="management"
        reorderAction={async () => ({})}
        tags={tags}
        updateAction={updateAction}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "编辑超市" }));
    fireEvent.change(document.querySelector('input[name="name"]')!, {
      target: { value: "重复标签" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(updateAction).toHaveBeenCalledOnce());

    await act(async () => {
      resolveUpdate?.({ error: "分类名称重复。", errorKey: "failure-2" });
    });

    expect(
      screen.getByRole("heading", { name: "编辑分类" }),
    ).toBeInTheDocument();
    expect(document.querySelector('input[name="name"]')).toHaveValue(
      "重复标签",
    );
  });

  it("归档失败时保留编辑对话框", async () => {
    let resolveArchive:
      | ((state: { error: string; errorKey: string }) => void)
      | null = null;
    const archiveAction = vi.fn(
      async () =>
        new Promise<{ error: string; errorKey: string }>((resolve) => {
          resolveArchive = resolve;
        }),
    );
    render(
      <MerchantTagManager
        active
        archiveAction={archiveAction}
        createAction={action}
        mode="management"
        reorderAction={async () => ({})}
        tags={tags}
        updateAction={action}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "编辑超市" }));
    fireEvent.click(screen.getByRole("button", { name: "归档分类" }));
    await waitFor(() => expect(archiveAction).toHaveBeenCalledOnce());
    expect(
      screen.getByRole("heading", { name: "编辑分类" }),
    ).toBeInTheDocument();

    await act(async () => {
      resolveArchive?.({
        error:
          merchantErrorMessages[merchantErrorCodes.merchantTagArchiveFailed],
        errorKey: "failure-3",
      });
    });

    expect(
      screen.getByRole("heading", { name: "编辑分类" }),
    ).toBeInTheDocument();
  });
});
