import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { TransactionListItem } from "types/transactions";
import type { TransactionSaveQueueItem } from "utils/transactionSaveQueue/types";

const mocks = vi.hoisted(() => ({
  discard: vi.fn(),
  items: [] as TransactionSaveQueueItem[],
  retryNow: vi.fn(),
}));

vi.mock(
  "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider",
  () => ({
    useTransactionSaveQueue: () => ({
      ledgerId: "ledger-1",
      queue: { discard: mocks.discard, retryNow: mocks.retryNow },
    }),
    useTransactionSaveQueueItems: () => mocks.items,
  }),
);

import { PendingUploadsTemplate } from "./PendingUploads";

const previewItem: TransactionListItem = {
  account_currency: "JPY",
  account_name: "现金",
  amount: "500",
  categoryItems: [],
  converted_amount: null,
  created_at: "2026-12-22T03:00:00.000Z",
  id: "request-1",
  merchant_icon_url: null,
  merchant_name: "便利店",
  note: null,
  recorder_name: null,
  transaction_at: "2026-12-22T03:00:00.000Z",
  type: "expense",
};

function queueItem(
  overrides: Partial<TransactionSaveQueueItem>,
): TransactionSaveQueueItem {
  return {
    appliedRecordId: null,
    attempts: 0,
    createdAt: 0,
    error: null,
    fields: [],
    id: "request-1",
    ledgerId: "ledger-1",
    operation: "create",
    previewItem,
    status: "pending",
    targetRecordId: null,
    uploading: false,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.items = [];
});

afterEach(() => {
  cleanup();
});

describe("PendingUploadsTemplate", () => {
  it("全部上传完时显示空状态", () => {
    mocks.items = [queueItem({ appliedRecordId: "record-1" })];
    render(<PendingUploadsTemplate />);
    expect(screen.getByText("所有记录都已上传。")).toBeInTheDocument();
  });

  it("服务器拒绝的放在「需要你处理」并显示原因，修改的可打开原记录", async () => {
    mocks.items = [
      queueItem({
        error: "付款账户已归档",
        id: "request-edit",
        operation: "saveEdit",
        status: "rejected",
        targetRecordId: "00000000-0000-4000-8000-000000009001",
      }),
      queueItem({ error: "服务器忙", id: "request-new" }),
    ];
    render(<PendingUploadsTemplate />);

    const rejected = screen.getByRole("region", { name: "需要你处理" });
    expect(within(rejected).getByText("修改")).toBeInTheDocument();
    expect(within(rejected).getByText("付款账户已归档")).toBeInTheDocument();
    expect(
      within(rejected).getByRole("link", { name: "打开记录" }),
    ).toHaveAttribute(
      "href",
      "/transactions/00000000-0000-4000-8000-000000009001/edit?returnTo=%2Fsettings%2Fpending-uploads",
    );
    await userEvent.click(
      within(rejected).getByRole("button", { name: "立即重试" }),
    );
    expect(mocks.retryNow).toHaveBeenCalledWith("request-edit");

    const waiting = screen.getByRole("region", { name: "等待上传" });
    expect(within(waiting).getByText("新增")).toBeInTheDocument();
    expect(within(waiting).getByText("服务器忙")).toBeInTheDocument();
    expect(
      within(waiting).queryByRole("link", { name: "打开记录" }),
    ).not.toBeInTheDocument();
  });

  it("从列表点进来时返回原来的页面，打开记录后再回到本页", () => {
    mocks.items = [
      queueItem({
        id: "request-edit",
        operation: "saveEdit",
        status: "rejected",
        targetRecordId: "00000000-0000-4000-8000-000000009001",
      }),
    ];
    render(<PendingUploadsTemplate returnTo="/transactions?type=expense" />);

    expect(screen.getByRole("link", { name: "返回" })).toHaveAttribute(
      "href",
      "/transactions?type=expense",
    );
    const openRecordHref = screen
      .getByRole("link", { name: "打开记录" })
      .getAttribute("href")!;
    expect(
      new URL(openRecordHref, "https://kuranote.invalid").searchParams.get(
        "returnTo",
      ),
    ).toBe(
      "/settings/pending-uploads?returnTo=%2Ftransactions%3Ftype%3Dexpense",
    );
  });

  it("被拒绝的新增可带着原内容回到记一笔，转账打开账户周转", () => {
    mocks.items = [
      queueItem({ error: "数据有误", status: "rejected" }),
      queueItem({
        error: "数据有误",
        fields: [["type", "transfer"]],
        id: "request-2",
        status: "rejected",
      }),
    ];
    render(<PendingUploadsTemplate />);
    expect(
      screen
        .getAllByRole("link", { name: "修改后重新保存" })
        .map((link) => link.getAttribute("href")),
    ).toEqual([
      "/transactions/new?retryRequest=request-1",
      "/transactions/new?method=transfer&retryRequest=request-2",
    ]);
    expect(
      screen.queryByRole("button", { name: "立即重试" }),
    ).not.toBeInTheDocument();
  });

  it("放弃这笔要先确认", async () => {
    mocks.items = [queueItem({ status: "rejected", error: "数据有误" })];
    render(<PendingUploadsTemplate />);

    await userEvent.click(screen.getByRole("button", { name: "放弃这笔" }));
    const dialog = screen.getByRole("dialog", { name: "放弃这笔记录？" });
    expect(mocks.discard).not.toHaveBeenCalled();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "放弃这笔" }),
    );
    expect(mocks.discard).toHaveBeenCalledWith("request-1");
  });

  it("正在上传的这一笔不能重试或放弃", () => {
    mocks.items = [queueItem({ uploading: true })];
    render(<PendingUploadsTemplate />);
    expect(screen.getByText("正在上传")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "立即重试" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "放弃这笔" })).toBeDisabled();
  });
});
