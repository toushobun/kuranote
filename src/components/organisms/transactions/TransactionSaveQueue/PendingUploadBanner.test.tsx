import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TransactionSaveQueueItem } from "utils/transactionSaveQueue/types";

const mocks = vi.hoisted(() => ({
  items: [] as Partial<TransactionSaveQueueItem>[],
}));

vi.mock("./TransactionSaveQueueProvider", () => ({
  useTransactionSaveQueueItems: () => mocks.items,
}));

import { PendingUploadBanner } from "./PendingUploadBanner";

afterEach(() => {
  cleanup();
});

describe("PendingUploadBanner", () => {
  it("刚保存、正在上传的不提醒", () => {
    mocks.items = [{ appliedRecordId: null, attempts: 1, status: "pending" }];
    const { container } = render(<PendingUploadBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it("被拒绝或多次没传上的记录数显示在提醒卡上，点了去待上传页", () => {
    mocks.items = [
      { appliedRecordId: null, attempts: 1, status: "rejected" },
      { appliedRecordId: null, attempts: 2, status: "pending" },
      { appliedRecordId: "record-1", attempts: 3, status: "pending" },
    ];
    render(<PendingUploadBanner />);
    expect(
      screen.getByRole("link", { name: /2 笔记录还没上传/ }),
    ).toHaveAttribute("href", "/settings/pending-uploads");
  });
});
