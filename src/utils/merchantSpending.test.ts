import { describe, expect, it } from "vitest";

import {
  formatMerchantLatestDate,
  getLatestActiveMonthIndex,
  getMerchantMonthlyAverage,
  getMerchantSpendingFlow,
} from "./merchantSpending";

describe("getMerchantSpendingFlow", () => {
  it("只有收入时按收入，其余按支出", () => {
    expect(getMerchantSpendingFlow({ expense: "0", income: "300000" })).toBe(
      "income",
    );
    expect(getMerchantSpendingFlow({ expense: "500", income: "200" })).toBe(
      "expense",
    );
    expect(getMerchantSpendingFlow({ expense: "0", income: "0" })).toBe(
      "expense",
    );
  });
});

describe("getMerchantMonthlyAverage", () => {
  it("累计除以月数并取整，没有记录时为 null", () => {
    expect(
      getMerchantMonthlyAverage(
        { expense: "1000", income: "0", monthSpan: 3 },
        "expense",
      ),
    ).toBe(333);
    expect(
      getMerchantMonthlyAverage(
        { expense: "0", income: "0", monthSpan: 0 },
        "expense",
      ),
    ).toBeNull();
  });
});

describe("formatMerchantLatestDate", () => {
  const now = new Date("2026-12-29T03:00:00.000Z");

  it("今年只写月 / 日，往年带年份（东京时间）", () => {
    expect(formatMerchantLatestDate("2026-12-27T16:00:00.000Z", now)).toBe(
      "12/28",
    );
    expect(formatMerchantLatestDate("2025-03-05T01:00:00.000Z", now)).toBe(
      "2025/3/5",
    );
  });
});

describe("getLatestActiveMonthIndex", () => {
  it("返回最后一个有记录的月份", () => {
    const month = (transactionCount: number) => ({
      expense: "0",
      income: "0",
      key: "2026-01",
      transactionCount,
    });
    expect(getLatestActiveMonthIndex([month(1), month(2), month(0)])).toBe(1);
    expect(getLatestActiveMonthIndex([month(0)])).toBe(-1);
  });
});
