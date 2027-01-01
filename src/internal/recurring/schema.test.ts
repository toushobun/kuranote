import { describe, expect, it } from "vitest";

import { recurringEntryInputSchema } from "./schema";

const input = {
  autoTime: "12:00",
  dueAction: "remind",
  enabled: true,
  name: "水费",
  schedule: {
    dayOfMonth: 10,
    dayRule: "fixed",
    endDate: null,
    frequency: "monthly",
    holidayCountry: "cn",
    holidayShift: "next",
    month: null,
    startDate: "2026-12-01",
    weekday: null,
  },
  template: {
    accountId: "00000000-0000-4000-8000-000000000001",
    note: null,
    transferAmount: 0,
    transferFeeAmount: null,
    transferTargetAccountId: "00000000-0000-4000-8000-000000000002",
    transferTargetAmount: null,
    type: "transfer",
  },
} as const;

describe("recurringEntryInputSchema", () => {
  it("金额可以是 0", () => {
    expect(recurringEntryInputSchema.safeParse(input).success).toBe(true);
  });

  it("明细待输入时只能提醒我记账", () => {
    const normal = {
      ...input,
      template: {
        items: [{ amount: null, categoryId: null, specialStatus: null }],
        merchantId: null,
        note: null,
        payments: [
          { accountId: "00000000-0000-4000-8000-000000000001", amount: null },
        ],
        type: "expense",
      },
    };
    expect(recurringEntryInputSchema.safeParse(normal).success).toBe(true);
    expect(
      recurringEntryInputSchema.safeParse({ ...normal, dueAction: "auto" })
        .success,
    ).toBe(false);
  });

  it("金额 0 的转账不能自动记下", () => {
    const result = recurringEntryInputSchema.safeParse({
      ...input,
      dueAction: "auto",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
      "dueAction",
    ]);
  });

  it("记账时间是 HH:MM", () => {
    expect(
      recurringEntryInputSchema.safeParse({ ...input, autoTime: "24:00" })
        .success,
    ).toBe(false);
  });
});
