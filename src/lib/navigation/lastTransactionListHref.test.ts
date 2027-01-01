import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  rememberTransactionListHref,
  useLastTransactionListHref,
} from "./lastTransactionListHref";

afterEach(() => {
  sessionStorage.clear();
});

describe("lastTransactionListHref", () => {
  it("没有记过时用 fallback", () => {
    const { result } = renderHook(() =>
      useLastTransactionListHref("ledger-1", "/transactions"),
    );
    expect(result.current).toBe("/transactions");
  });

  it("记下后马上换成同一账本上次的筛选网址", () => {
    const { result } = renderHook(() =>
      useLastTransactionListHref("ledger-1", "/transactions"),
    );
    act(() =>
      rememberTransactionListHref("ledger-1", "/transactions?type=expense"),
    );
    expect(result.current).toBe("/transactions?type=expense");
  });

  it("别的账本记下的筛选不沿用", () => {
    rememberTransactionListHref("ledger-2", "/transactions?type=expense");
    const { result } = renderHook(() =>
      useLastTransactionListHref("ledger-1", "/transactions"),
    );
    expect(result.current).toBe("/transactions");
  });

  it("不是明细页的网址或内容损坏时当作没有", () => {
    sessionStorage.setItem(
      "kuranote:last-transaction-list",
      JSON.stringify({ href: "https://example.com", ledgerId: "ledger-1" }),
    );
    const { result, rerender } = renderHook(() =>
      useLastTransactionListHref("ledger-1", "/transactions"),
    );
    expect(result.current).toBe("/transactions");

    sessionStorage.setItem("kuranote:last-transaction-list", "{");
    rerender();
    expect(result.current).toBe("/transactions");
  });
});
