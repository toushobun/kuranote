import { afterEach, describe, expect, it } from "vitest";

import {
  parseTransactionListDisplaySettings,
  readStaleTransactionListUrlSettings,
  transactionsListHref,
} from "./transactionListUrl";

const merchantId = "00000000-0000-4000-8000-000000001001";
const accountId = "00000000-0000-4000-8000-000000000043";

describe("transactionListUrl", () => {
  it("默认分组与没有筛选时就是明细页网址", () => {
    expect(
      transactionsListHref({
        filters: { recordType: "all" },
        groupBy: "month",
      }),
    ).toBe("/transactions");
  });

  it("分组与筛选写进网址后能原样读回", () => {
    const settings = {
      filters: {
        accountId,
        dateFrom: "2026-01-01",
        dateTo: "2026-01-31",
        holderId: "none",
        merchantId,
        recordType: "expense" as const,
        specialStatuses: [
          "reimbursed" as const,
          "pendingReimbursement" as const,
        ],
      },
      groupBy: "merchant" as const,
      returnTo: "/statistics?month=2026-01&flow=income",
    };
    const href = transactionsListHref(settings);
    const params = Object.fromEntries(
      new URL(href, "https://example.test").searchParams,
    );

    expect(href.startsWith("/transactions?")).toBe(true);
    expect(parseTransactionListDisplaySettings(params)).toEqual(settings);
  });

  it("不合法的参数一律忽略", () => {
    expect(
      parseTransactionListDisplaySettings({
        account: "not-a-uuid",
        from: "2026/01/01",
        group: "unknown",
        holder: "someone",
        status: "reimbursed,unknown,reimbursed",
        returnTo: "/settings",
        type: "refundableExpense",
      }),
    ).toEqual({
      filters: { recordType: "all", specialStatuses: ["reimbursed"] },
      groupBy: "month",
      returnTo: undefined,
    });
  });

  it("同名参数出现多次时只取第一个", () => {
    expect(
      parseTransactionListDisplaySettings({ group: ["year", "merchant"] })
        .groupBy,
    ).toBe("year");
  });
});

describe("readStaleTransactionListUrlSettings（#1431）", () => {
  const current = {
    filters: { recordType: "all" as const },
    groupBy: "month" as const,
  };

  afterEach(() => window.history.replaceState(null, "", "/"));

  it("网址里的筛选与页面数据不一致时返回网址里的设置", () => {
    window.history.replaceState(null, "", "/transactions?type=expense");
    expect(readStaleTransactionListUrlSettings(current)).toMatchObject({
      filters: { recordType: "expense" },
      groupBy: "month",
    });
  });

  it("一致或不在明细页时返回 null", () => {
    window.history.replaceState(null, "", "/transactions");
    expect(readStaleTransactionListUrlSettings(current)).toBeNull();
    window.history.replaceState(null, "", "/dashboard?type=expense");
    expect(readStaleTransactionListUrlSettings(current)).toBeNull();
  });
});
