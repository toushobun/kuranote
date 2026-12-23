import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { transactionListStickyTopVar } from "organisms/transactions/TransactionMonthList/transactionListStickyTop";

import { TransactionsStickyHeader } from "./TransactionsStickyHeader";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("TransactionsStickyHeader", () => {
  it("顶部一排吸顶，并把月份标题的停靠位置（这一排的位置 + 高度）写到页面上", () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(56);
    const { container, unmount } = render(
      <div data-page-background="transactions">
        <TransactionsStickyHeader>
          <h1>小票明细</h1>
        </TransactionsStickyHeader>
      </div>,
    );
    const frame = container.firstElementChild as HTMLElement;

    expect(screen.getByRole("heading").parentElement).toHaveStyle({
      position: "sticky",
    });
    expect(frame.style.getPropertyValue(transactionListStickyTopVar)).toBe(
      "56px",
    );

    unmount();
    expect(frame.style.getPropertyValue(transactionListStickyTopVar)).toBe("");
  });
});
