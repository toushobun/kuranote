import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { createTransactionListItem } from "@/test/mocks/transactions";

import {
  ListSelectionContext,
  useListSelectionState,
} from "organisms/listSelection/useListSelection";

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
