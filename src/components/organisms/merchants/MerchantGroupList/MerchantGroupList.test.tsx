import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createMerchantRow, createMerchantTagRow } from "test/mocks/merchants";
import { merchantErrorCodes, merchantErrorMessages } from "internal/merchant";
import { dragSortable, dropSortable, mockSortableRects } from "test/sortable";
import { expectFirstVisibleStackChildHasNoTopMargin } from "test/formStackSpacing";

import { MerchantGroupList } from "./MerchantGroupList";

const tags = [
  createMerchantTagRow({ id: "tag-1", name: "超市" }),
  createMerchantTagRow({
    icon: "parcel",
    id: "tag-2",
    name: "电商",
    sort_order: 1,
  }),
];
const merchants = [
  createMerchantRow({ id: "m-1", display_name: "来福超市", tags: [tags[0]] }),
  createMerchantRow({
    id: "m-2",
    display_name: "Amazon",
    note: "日用品",
    tags: [tags[0], tags[1]],
  }),
  createMerchantRow({ id: "m-3", display_name: "楽天", tags: [tags[1]] }),
  createMerchantRow({ id: "m-4", display_name: "街边小店", tags: [] }),
];
const action = vi.fn(async () => ({}));

function renderGroupList(
  overrides: Partial<ComponentProps<typeof MerchantGroupList>> = {},
) {
  return render(
    <MerchantGroupList
      archiveTagAction={action}
      canManageMerchants
      createTagAction={action}
      ledgerId="ledger-1"
      merchants={merchants}
      reorderMerchantsAction={async () => ({})}
      reorderTagsAction={async () => ({})}
      tags={tags}
      updateTagAction={action}
      {...overrides}
    />,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe("MerchantGroupList", () => {
  it("每个分类一张卡片，显示商家数；没有分类的商家归入最后的「其他」", () => {
    renderGroupList();

    const toggles = screen.getAllByRole("button", { name: /^展开/ });
    expect(toggles.map((toggle) => toggle.getAttribute("aria-label"))).toEqual([
      "展开超市",
      "展开电商",
      "展开其他",
    ]);
    expect(toggles[0]).toHaveTextContent("2 个商家");
    expect(toggles[2]).toHaveTextContent("1 个商家");
    expect(
      screen.queryByRole("button", { name: "编辑其他" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "调整其他排序" }),
    ).not.toBeInTheDocument();
  });

  it("收起时不渲染商家，展开后列出该分类的商家与备注，多分类商家在各组都出现", () => {
    renderGroupList();
    expect(screen.queryByText("来福超市")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "展开超市" }));
    fireEvent.click(screen.getByRole("button", { name: "展开电商" }));

    expect(screen.getByText("来福超市")).toBeInTheDocument();
    expect(screen.getAllByText("Amazon")).toHaveLength(2);
    expect(screen.getAllByText("日用品")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "编辑来福超市" })).toHaveAttribute(
      "href",
      "/merchants/m-1/edit",
    );
    expect(screen.getByRole("button", { name: "收起超市" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("展开状态按账本存进 sessionStorage，重新进入时恢复", async () => {
    const { unmount } = renderGroupList();
    fireEvent.click(screen.getByRole("button", { name: "展开电商" }));
    unmount();

    renderGroupList();
    expect(
      await screen.findByRole("button", { name: "收起电商" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "展开超市" }),
    ).toBeInTheDocument();
  });

  it("分类没有商家时展开显示空提示", () => {
    renderGroupList({ merchants: [] });
    fireEvent.click(screen.getByRole("button", { name: "展开超市" }));
    expect(screen.getByText("当前分类下还没有商家。")).toBeInTheDocument();
  });

  it("只读成员不显示编辑、排序与新增分类，商家行只能进详情", () => {
    renderGroupList({ canManageMerchants: false });
    fireEvent.click(screen.getByRole("button", { name: "展开超市" }));

    expect(
      screen.queryByRole("button", { name: "编辑超市" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^调整.*排序$/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "新增分类" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /^编辑/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "来福超市的消费详情" }),
    ).toBeInTheDocument();
  });

  it("拖动分类时实时让位，松手后提交分类排序", async () => {
    const reorderTagsAction = vi.fn(async (data: FormData) => {
      void data;
      return {};
    });
    const { container } = renderGroupList({ reorderTagsAction });
    mockSortableRects({ "tag-1": 0, "tag-2": 100 });
    const handle = screen.getByRole("button", { name: "调整超市排序" });
    await dragSortable(handle, 20, 140, "touch");
    expect(
      container
        .querySelector('[data-sortable-id="tag-2"]')
        ?.getAttribute("style"),
    ).toContain("-100px");
    expect(reorderTagsAction).not.toHaveBeenCalled();
    await dropSortable();
    await waitFor(() => expect(reorderTagsAction).toHaveBeenCalledOnce());
    expect(reorderTagsAction.mock.calls[0][0].get("tagIds")).toBe(
      JSON.stringify(["tag-2", "tag-1"]),
    );
  });

  it("分组内拖动商家只调整组内顺序，提交全部商家的顺序", async () => {
    const reorderMerchantsAction = vi.fn(async (data: FormData) => {
      void data;
      return {};
    });
    renderGroupList({ reorderMerchantsAction });
    fireEvent.click(screen.getByRole("button", { name: "展开电商" }));
    const group = screen
      .getByRole("button", { name: "收起电商" })
      .closest(".MuiPaper-root") as HTMLElement;
    mockSortableRects({ "m-2": 0, "m-3": 100 });
    await dragSortable(
      within(group).getByRole("button", { name: "调整Amazon排序" }),
      20,
      140,
    );
    await dropSortable();

    await waitFor(() => expect(reorderMerchantsAction).toHaveBeenCalledOnce());
    expect(reorderMerchantsAction.mock.calls[0][0].get("merchantIds")).toBe(
      JSON.stringify(["m-1", "m-3", "m-2", "m-4"]),
    );
  });

  it("打开新增与编辑分类弹窗", async () => {
    renderGroupList();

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
      screen.getByRole("button", { name: "删除分类" }),
    ).toBeInTheDocument();
  });

  it("保存分类成功后关闭弹窗并提示保存成功", async () => {
    const updateAction = vi.fn(async () => ({
      success: "保存成功",
      successKey: "success-1",
    }));
    renderGroupList({ updateTagAction: updateAction });

    fireEvent.click(screen.getByRole("button", { name: "编辑超市" }));
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(await screen.findByText("保存成功")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "编辑分类" }),
      ).not.toBeInTheDocument(),
    );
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
    renderGroupList({
      createTagAction: createAction,
    });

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
    renderGroupList({
      updateTagAction: updateAction,
    });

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
    renderGroupList({
      archiveTagAction: archiveAction,
    });

    fireEvent.click(screen.getByRole("button", { name: "编辑超市" }));
    fireEvent.click(screen.getByRole("button", { name: "删除分类" }));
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
