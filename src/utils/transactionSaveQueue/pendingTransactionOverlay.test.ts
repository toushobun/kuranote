import { describe, expect, it } from "vitest";

import type {
  TransactionDateGroup,
  TransactionListItem,
} from "types/transactions";
import { createTransactionAmountSummary } from "utils/transactions";

import {
  applyPendingTransactionOverlay,
  buildPendingTransactionOverlay,
  withoutAddedPendingTransactions,
} from "./pendingTransactionOverlay";
import type { TransactionSaveQueueItem } from "./types";

function listItem(id: string, transactionAt: string): TransactionListItem {
  return {
    account_currency: "JPY",
    account_name: "现金",
    amount: "100",
    categoryItems: [],
    converted_amount: null,
    created_at: transactionAt,
    id,
    merchant_icon_url: null,
    merchant_name: "便利店",
    note: null,
    recorder_name: null,
    transaction_at: transactionAt,
    type: "expense",
  };
}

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
    previewItem: null,
    status: "pending",
    targetRecordId: null,
    uploading: false,
    ...overrides,
  };
}

function dateGroup(
  date: string,
  items: TransactionListItem[],
): TransactionDateGroup {
  return {
    date,
    items,
    label: date,
    summary: { ...createTransactionAmountSummary("JPY"), expense: "100" },
  };
}

const options = { currency: "JPY", monthKey: "2026-12" };

describe("buildPendingTransactionOverlay", () => {
  it("新增、修改显示预览与上传状态，删除隐藏原行，没有预览的修改只标记原行", () => {
    const overlay = buildPendingTransactionOverlay([
      queueItem({
        id: "request-new",
        previewItem: listItem("ignored", "2026-12-20T01:00:00Z"),
      }),
      queueItem({
        id: "request-edit",
        operation: "saveEdit",
        previewItem: listItem("ignored", "2026-12-19T01:00:00Z"),
        status: "rejected",
        targetRecordId: "record-edit",
      }),
      queueItem({
        id: "request-void",
        operation: "void",
        targetRecordId: "record-void",
      }),
      queueItem({
        id: "request-adjust",
        operation: "updateBalanceAdjustment",
        targetRecordId: "record-adjust",
      }),
    ]);

    expect(overlay.added).toMatchObject([
      { id: "request-new", uploadStatus: "uploading" },
    ]);
    expect(overlay.replaced.get("record-edit")).toMatchObject({
      id: "record-edit",
      uploadStatus: "failed",
    });
    expect([...overlay.hiddenIds]).toEqual(["record-void"]);
    expect([...overlay.statusById]).toEqual([["record-adjust", "uploading"]]);
  });

  it("上传成功后用正式记录 ID 显示、不再带上传状态，等列表刷新出来后让位", () => {
    const overlay = buildPendingTransactionOverlay([
      queueItem({
        appliedRecordId: "record-new",
        previewItem: listItem("ignored", "2026-12-20T01:00:00Z"),
      }),
    ]);
    expect(overlay.added[0]).toMatchObject({ id: "record-new" });
    expect(overlay.added[0]?.uploadStatus).toBeUndefined();

    const groups = applyPendingTransactionOverlay(
      [
        dateGroup("2026-12-20", [
          listItem("record-new", "2026-12-20T01:00:00Z"),
        ]),
      ],
      overlay,
      options,
    );
    expect(groups[0]?.items.map((item) => item.id)).toEqual(["record-new"]);
    expect(groups[0]?.items[0]?.uploadStatus).toBeUndefined();
  });
});

describe("applyPendingTransactionOverlay", () => {
  it("新增放进对应日期（没有就新建日期分组），按时间倒序，别的月份不放", () => {
    const overlay = buildPendingTransactionOverlay([
      queueItem({
        id: "request-a",
        previewItem: listItem("x", "2026-12-20T05:00:00Z"),
      }),
      queueItem({
        id: "request-b",
        previewItem: listItem("x", "2026-12-22T01:00:00Z"),
      }),
      queueItem({
        id: "request-c",
        previewItem: listItem("x", "2026-11-30T01:00:00Z"),
      }),
    ]);
    const groups = applyPendingTransactionOverlay(
      [dateGroup("2026-12-20", [listItem("record-1", "2026-12-20T01:00:00Z")])],
      overlay,
      options,
    );

    expect(
      groups.map((group) => [group.date, group.items.map((item) => item.id)]),
    ).toEqual([
      ["2026-12-22", ["request-b"]],
      ["2026-12-20", ["request-a", "record-1"]],
    ]);
    expect(groups[0]?.summary).toEqual(createTransactionAmountSummary("JPY"));
    expect(groups[1]?.summary.expense).toBe("100");
  });

  it("改了日期的记录移到新日期，删光的日期分组不显示", () => {
    const overlay = buildPendingTransactionOverlay([
      queueItem({
        operation: "saveEdit",
        previewItem: listItem("x", "2026-12-21T01:00:00Z"),
        targetRecordId: "record-1",
      }),
      queueItem({
        id: "request-void",
        operation: "void",
        targetRecordId: "record-2",
      }),
    ]);
    const groups = applyPendingTransactionOverlay(
      [
        dateGroup("2026-12-20", [listItem("record-1", "2026-12-20T01:00:00Z")]),
        dateGroup("2026-12-19", [listItem("record-2", "2026-12-19T01:00:00Z")]),
      ],
      overlay,
      options,
    );

    expect(
      groups.map((group) => [group.date, group.items.map((item) => item.id)]),
    ).toEqual([["2026-12-21", ["record-1"]]]);
    expect(groups[0]?.items[0]?.uploadStatus).toBe("uploading");
  });

  it("不按月份分组（不传 monthKey）时改了日期的记录留在本组的新日期下", () => {
    const overlay = buildPendingTransactionOverlay([
      queueItem({
        operation: "saveEdit",
        previewItem: listItem("x", "2026-10-05T01:00:00Z"),
        targetRecordId: "record-1",
      }),
    ]);
    const groups = applyPendingTransactionOverlay(
      [dateGroup("2026-12-20", [listItem("record-1", "2026-12-20T01:00:00Z")])],
      overlay,
      { currency: "JPY" },
    );

    expect(
      groups.map((group) => [group.date, group.items.map((item) => item.id)]),
    ).toEqual([["2026-10-05", ["record-1"]]]);
  });
});

describe("withoutAddedPendingTransactions", () => {
  it("去掉新增的行，保留已有行的修改、删除与上传状态", () => {
    const overlay = withoutAddedPendingTransactions(
      buildPendingTransactionOverlay([
        queueItem({
          id: "request-new",
          previewItem: listItem("x", "2026-12-20T05:00:00Z"),
        }),
        queueItem({
          id: "request-edit",
          operation: "saveEdit",
          previewItem: {
            ...listItem("x", "2026-12-20T01:00:00Z"),
            merchant_name: "超市",
          },
          targetRecordId: "record-1",
        }),
        queueItem({
          id: "request-void",
          operation: "void",
          targetRecordId: "record-2",
        }),
      ]),
    );
    const groups = applyPendingTransactionOverlay(
      [
        dateGroup("2026-12-20", [
          listItem("record-1", "2026-12-20T01:00:00Z"),
          listItem("record-2", "2026-12-20T00:30:00Z"),
        ]),
      ],
      overlay,
      options,
    );

    expect(groups[0]?.items).toMatchObject([
      { id: "record-1", merchant_name: "超市", uploadStatus: "uploading" },
    ]);
  });
});
