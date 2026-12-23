import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createTransactionListItem } from "@/test/mocks/transactions";
import { swipeRow } from "@/test/swipeRow";

import {
  ListSelectionContext,
  useListSelectionState,
} from "organisms/listSelection/useListSelection";

import { ListRowDeleteContext } from "organisms/listSelection/useListRowDelete";

import { TransactionRowLink } from "./TransactionRowLink";

afterEach(() => {
  cleanup();
});

describe("TransactionRowLink", () => {
  it("整行链接到传入的记录页地址", () => {
    render(
      <TransactionRowLink
        href="/transactions/record-1/edit"
        item={createTransactionListItem({
          id: "record-1",
          merchant_name: "便利店",
        })}
      />,
    );

    expect(screen.getByRole("link", { name: /便利店/ })).toHaveAttribute(
      "href",
      "/transactions/record-1/edit",
    );
  });
});

describe("TransactionRowLink 多选（#1327）", () => {
  function SelectableRows() {
    const selection = useListSelectionState();
    return (
      <ListSelectionContext.Provider value={selection}>
        <button onClick={() => selection.enter()} type="button">
          选择
        </button>
        <button onClick={selection.toggleAll} type="button">
          全选
        </button>
        <span>{`已选 ${selection.selectedIds.join(",")}`}</span>
        <TransactionRowLink
          href="/transactions/record-1/edit"
          item={createTransactionListItem({
            id: "record-1",
            merchant_name: "便利店",
          })}
        />
        <TransactionRowLink
          href="/settings/pending-uploads"
          item={createTransactionListItem({
            id: "record-2",
            merchant_name: "上传中",
            uploadStatus: "uploading",
          })}
        />
      </ListSelectionContext.Provider>
    );
  }

  it("选择模式下整行变成勾选框，点一下选中；还在上传的记录不能选", () => {
    render(<SelectableRows />);

    fireEvent.click(screen.getByRole("button", { name: "选择" }));
    const row = screen.getByRole("checkbox", { name: /便利店/ });
    expect(row).toHaveAttribute("aria-checked", "false");
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /上传中/ })).toBeInTheDocument();

    fireEvent.click(row);

    expect(row).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("已选 record-1")).toBeInTheDocument();
  });

  it("全选只选显示出来、能选的行", () => {
    render(<SelectableRows />);

    fireEvent.click(screen.getByRole("button", { name: "选择" }));
    fireEvent.click(screen.getByRole("button", { name: "全选" }));

    expect(screen.getByText("已选 record-1")).toBeInTheDocument();
  });

  it("不在多选列表里时保持链接", () => {
    render(
      <TransactionRowLink
        href="/transactions/record-1/edit"
        item={createTransactionListItem({
          id: "record-1",
          merchant_name: "便利店",
        })}
      />,
    );

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});

describe("TransactionRowLink 左滑删除（#1387）", () => {
  it("在能删除的列表里左滑露出删除，点了删除这一笔", () => {
    const deleteOne = vi.fn();
    render(
      <ListRowDeleteContext.Provider value={deleteOne}>
        <TransactionRowLink
          href="/transactions/record-1/edit"
          item={createTransactionListItem({
            id: "record-1",
            merchant_name: "便利店",
          })}
        />
      </ListRowDeleteContext.Provider>,
    );

    swipeRow(screen.getByRole("link", { name: /便利店/ }), 300, 200);
    fireEvent.click(screen.getByRole("button", { name: "删除" }));

    expect(deleteOne).toHaveBeenCalledWith("record-1");
  });

  it("能复制的记录左滑时「复制」在「删除」前面，打开记一笔", () => {
    render(
      <ListRowDeleteContext.Provider value={vi.fn()}>
        <TransactionRowLink
          copyHref="/transactions/new?copyFrom=record-1"
          href="/transactions/record-1/edit"
          item={createTransactionListItem({
            id: "record-1",
            merchant_name: "便利店",
          })}
        />
      </ListRowDeleteContext.Provider>,
    );

    swipeRow(screen.getByRole("link", { name: /便利店/ }), 300, 100);

    const copy = screen.getByRole("link", { name: "复制" });
    expect(copy).toHaveAttribute("href", "/transactions/new?copyFrom=record-1");
    expect(
      copy.compareDocumentPosition(
        screen.getByRole("button", { name: "删除" }),
      ),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("还在上传的记录与不能删除的列表（如首页）不能左滑", () => {
    render(
      <>
        <ListRowDeleteContext.Provider value={vi.fn()}>
          <TransactionRowLink
            href="/settings/pending-uploads"
            item={createTransactionListItem({
              id: "record-2",
              merchant_name: "上传中",
              uploadStatus: "uploading",
            })}
          />
        </ListRowDeleteContext.Provider>
        <TransactionRowLink
          href="/transactions/record-3/edit"
          item={createTransactionListItem({
            id: "record-3",
            merchant_name: "首页",
          })}
        />
      </>,
    );

    swipeRow(screen.getByRole("link", { name: /上传中/ }), 300, 200);
    swipeRow(screen.getByRole("link", { name: /首页/ }), 300, 200);

    expect(screen.queryByText("删除")).not.toBeInTheDocument();
  });
});
