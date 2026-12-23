import { describe, expect, it } from "vitest";

import {
  parseStatisticsViewParams,
  rankingTransactionsHref,
  statisticsViewHref,
} from "./statisticsUrl";

const categoryId = "00000000-0000-4000-8000-000000000101";
const merchantId = "00000000-0000-4000-8000-000000000201";

describe("statisticsUrl（#1337）", () => {
  it("默认的收支方向与排行页签不写进网址", () => {
    expect(
      statisticsViewHref({
        flow: "expense",
        month: "2026-12",
        ranking: "category",
      }),
    ).toBe("/statistics?month=2026-12");
    expect(
      statisticsViewHref({
        flow: "income",
        month: "2026-12",
        ranking: "merchant",
      }),
    ).toBe("/statistics?flow=income&month=2026-12&ranking=merchant");
  });

  it("读取网址里的收支方向与排行页签，不合法时用默认值", () => {
    expect(
      parseStatisticsViewParams({ flow: "income", ranking: "merchant" }),
    ).toEqual({ flow: "income", ranking: "merchant" });
    expect(
      parseStatisticsViewParams({ flow: "transfer", ranking: ["x"] }),
    ).toEqual({ flow: "expense", ranking: "category" });
  });

  it("分类排行点进明细：按支出、当月与小分类筛选，带返回统计页", () => {
    const href = rankingTransactionsHref(
      { flow: "expense", month: "2026-02", ranking: "category" },
      "category",
      categoryId,
    );
    const params = new URL(href, "https://example.test").searchParams;

    expect(href.startsWith("/transactions?")).toBe(true);
    expect(Object.fromEntries(params)).toEqual({
      category: categoryId,
      from: "2026-02-01",
      returnTo: "/statistics?month=2026-02",
      to: "2026-02-28",
      type: "expense",
    });
  });

  it("商家排行点进明细：返回时回到商家页签", () => {
    const href = rankingTransactionsHref(
      { flow: "income", month: "2026-12", ranking: "category" },
      "merchant",
      merchantId,
    );
    const params = new URL(href, "https://example.test").searchParams;

    expect(params.get("merchant")).toBe(merchantId);
    expect(params.get("type")).toBe("income");
    expect(params.get("returnTo")).toBe(
      "/statistics?flow=income&month=2026-12&ranking=merchant",
    );
  });
});
