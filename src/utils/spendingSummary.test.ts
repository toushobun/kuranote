import { describe, expect, it, vi } from "vitest";

import { createSpendingSummary } from "test/mocks/spending";

import { categoryMergeTree } from "organisms/categories/CategoryMergeSection/categoryMergeFixtures";

import {
  buildCategoryRankDetails,
  buildSpendingRankItems,
  formatSpendingLatestDate,
  getAccountSpendingMetrics,
  getLatestActiveMonthIndex,
  getSpendingFlow,
  getSpendingMetrics,
  getSpendingMonthlyAverage,
} from "./spendingSummary";

describe("getSpendingFlow", () => {
  it("只有收入时按收入，其余按支出", () => {
    expect(getSpendingFlow({ expense: "0", income: "300000" })).toBe("income");
    expect(getSpendingFlow({ expense: "500", income: "200" })).toBe("expense");
    expect(getSpendingFlow({ expense: "0", income: "0" })).toBe("expense");
  });
});

describe("getSpendingMonthlyAverage", () => {
  it("累计除以月数并取整，没有记录时为 null", () => {
    expect(
      getSpendingMonthlyAverage(
        { expense: "1000", income: "0", monthSpan: 3 },
        "expense",
      ),
    ).toBe(333);
    expect(
      getSpendingMonthlyAverage(
        { expense: "0", income: "0", monthSpan: 0 },
        "expense",
      ),
    ).toBeNull();
  });
});

describe("formatSpendingLatestDate", () => {
  const now = new Date("2026-12-29T03:00:00.000Z");

  it("今年只写月 / 日，往年带年份（东京时间）", () => {
    expect(formatSpendingLatestDate("2026-12-27T16:00:00.000Z", now)).toBe(
      "12/28",
    );
    expect(formatSpendingLatestDate("2025-03-05T01:00:00.000Z", now)).toBe(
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

describe("getSpendingMetrics", () => {
  it("笔数 / 月均 / 最近一次", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-29T03:00:00.000Z"));
    try {
      expect(
        getSpendingMetrics(
          createSpendingSummary({ expense: "2200", monthSpan: 2 }),
          "expense",
        ),
      ).toEqual([
        { label: "笔数", value: "312 笔" },
        { label: "月均", value: "¥1,100" },
        { label: "最近一次", value: "12/28" },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("没有记录时月均与最近一次显示 —", () => {
    const metrics = getSpendingMetrics(
      createSpendingSummary({ latestTransactionAt: null, monthSpan: 0 }),
      "expense",
    );
    expect(metrics.map((metric) => metric.value).slice(1)).toEqual(["—", "—"]);
  });
});

describe("getAccountSpendingMetrics", () => {
  it("本月支出 / 本月收入取所选年份里的本月，没有时为 0", () => {
    const summary = createSpendingSummary();
    expect(
      getAccountSpendingMetrics(summary, new Date("2026-12-29T03:00:00.000Z")),
    ).toEqual([
      { label: "本月支出", value: "¥7,880" },
      { label: "本月收入", value: "¥0" },
      { label: "笔数", value: "312 笔" },
    ]);
    expect(
      getAccountSpendingMetrics(
        summary,
        new Date("2027-01-05T03:00:00.000Z"),
      )[0].value,
    ).toBe("¥0");
  });
});

describe("buildSpendingRankItems", () => {
  const entry = (id: string, expense: string, income = "0") => ({
    expense,
    id,
    income,
    name: id,
    transactionCount: 1,
  });

  it("只留这个方向有金额的，金额大的在前，并带上图标", () => {
    expect(
      buildSpendingRankItems(
        [entry("a", "100"), entry("b", "0", "50"), entry("c", "300")],
        "expense",
        new Map([["c", { iconName: "bento", parentName: "餐饮" }]]),
      ),
    ).toEqual([
      {
        amount: "300",
        iconName: "bento",
        id: "c",
        name: "c",
        parentName: "餐饮",
        transactionCount: 1,
      },
      { amount: "100", id: "a", name: "a", transactionCount: 1 },
    ]);
  });
});

describe("buildCategoryRankDetails", () => {
  it("小分类的图标，需要时带所属大分类", () => {
    const lunch = categoryMergeTree[0].children[1];
    expect(
      buildCategoryRankDetails(categoryMergeTree, true).get(lunch.id),
    ).toEqual({ iconName: "bento", parentName: "餐饮" });
    expect(
      buildCategoryRankDetails(categoryMergeTree, false).get(lunch.id),
    ).toEqual({ iconName: "bento" });
  });
});
