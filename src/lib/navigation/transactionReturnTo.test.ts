import { describe, expect, it } from "vitest";

import {
  getTransactionListReturnTo,
  getTransactionReturnTo,
} from "./transactionReturnTo";

describe("getTransactionReturnTo", () => {
  it.each([
    "/transactions",
    "/transactions?group=merchant&type=expense",
    "/transactions/search?q=%E5%92%96%E5%95%A1",
    "/dashboard",
    "/settings/activity",
    "/settings/pending-uploads",
  ])("接受点进来的站内页面：%s", (value) => {
    expect(getTransactionReturnTo(value)).toBe(value);
  });

  it.each([
    null,
    "",
    "https://example.com/transactions",
    "//example.com/transactions",
    "/transactions/new",
    "/transactions/new?method=transfer",
    "/transactions/abc/edit",
  ])("站外网址与记账页自身视为没有：%s", (value) => {
    expect(getTransactionReturnTo(value)).toBeNull();
  });
});

describe("getTransactionListReturnTo（#1337）", () => {
  it("只接受统计页", () => {
    expect(
      getTransactionListReturnTo("/statistics?month=2026-12&flow=income"),
    ).toBe("/statistics?month=2026-12&flow=income");
    expect(getTransactionListReturnTo("/transactions")).toBeNull();
    expect(getTransactionListReturnTo("//example.com/statistics")).toBeNull();
    expect(getTransactionListReturnTo(undefined)).toBeNull();
  });
});
