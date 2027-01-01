// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CurrentLedger } from "internal/ledger";
import type {
  TransactionGroupRepository,
  TransactionGroupSummaryRow,
} from "internal/transaction/repository/transactionRepository";
import type { TransactionReadDependencies } from "internal/transaction/service/read/transactionContext";

import {
  loadMerchantSpendingTotals,
  loadSpendingRanking,
  loadSpendingSummary,
} from "./spending";

const merchantId = "00000000-0000-4000-8000-000000000001";
const accountId = "00000000-0000-4000-8000-000000000002";
const parentCategoryId = "00000000-0000-4000-8000-000000000003";
const merchant = { id: merchantId, kind: "merchant" } as const;
const currentLedger: CurrentLedger = {
  baseCurrency: "JPY",
  currentUserId: "user-1",
  currentUserRole: "owner",
  id: "ledger-1",
  name: "家庭账本",
};

function row(
  key: string,
  expense: number,
  count: number,
  latest = "2026-12-28T01:00:00.000Z",
): TransactionGroupSummaryRow {
  return {
    balance: String(-expense),
    expense: String(expense),
    group_currency: "JPY",
    group_id: key,
    group_key: key,
    group_label: key,
    income: "0",
    latest_transaction_at: latest,
    shared_payment_record_count: 0,
    shared_payment_record_total_amount: 0,
    transaction_count: count,
  };
}

type LoadInput = Parameters<
  TransactionGroupRepository["loadGroupSummaries"]
>[0];

function createDependencies(
  load: (input: LoadInput) => TransactionGroupSummaryRow[],
) {
  const loadGroupSummaries = vi.fn(async (input: LoadInput) => load(input));
  return {
    dependencies: {
      transactionRepository: { loadGroupSummaries },
    } as unknown as TransactionReadDependencies<TransactionGroupRepository>,
    loadGroupSummaries,
  };
}

// 2025-03 开始记录，2026 年有 8 月、12 月两个月。
function sampleRows(input: LoadInput) {
  if (input.groupBy === "merchant") return [row(merchantId, 21000, 7)];
  if (input.groupBy === "year")
    return [row("2026", 20000, 5), row("2025", 1000, 2)];
  if (input.dateEnd?.startsWith("2025")) {
    return [row("2025-05", 600, 1), row("2025-03", 400, 1)];
  }
  return [row("2026-12", 7880, 3), row("2026-08", 12120, 2)];
}

describe("loadSpendingSummary", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 东京时间 2026-12-29。
    vi.setSystemTime(new Date("2026-12-29T03:00:00.000Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("返回累计、最近一笔、第一笔所在月份与最近一年的 12 个月", async () => {
    const { dependencies } = createDependencies(sampleRows);

    const summary = await loadSpendingSummary(
      dependencies,
      currentLedger,
      merchant,
    );

    expect(summary).toMatchObject({
      currency: "JPY",
      expense: "21000",
      firstMonthKey: "2025-03",
      latestTransactionAt: "2026-12-28T01:00:00.000Z",
      monthSpan: 22,
      transactionCount: 7,
      year: 2026,
      years: [2026, 2025],
    });
    expect(summary.months).toHaveLength(12);
    expect(summary.months[7]).toEqual({
      expense: "12120",
      income: "0",
      key: "2026-08",
      transactionCount: 2,
    });
    expect(summary.months[0].expense).toBe("0");
  });

  it("指定有记录的年份时读这一年；没有记录的年份按最近一年", async () => {
    const { dependencies } = createDependencies(sampleRows);

    const older = await loadSpendingSummary(
      dependencies,
      currentLedger,
      merchant,
      2025,
    );
    const missing = await loadSpendingSummary(
      dependencies,
      currentLedger,
      merchant,
      2019,
    );

    expect(older.year).toBe(2025);
    expect(older.months[2].expense).toBe("400");
    expect(older.firstMonthKey).toBe("2025-03");
    expect(missing.year).toBe(2026);
  });

  it("没有记录时金额为 0、没有年份", async () => {
    const { dependencies } = createDependencies(() => []);

    const summary = await loadSpendingSummary(
      dependencies,
      currentLedger,
      merchant,
    );

    expect(summary).toMatchObject({
      expense: "0",
      firstMonthKey: null,
      latestTransactionAt: null,
      monthSpan: 0,
      transactionCount: 0,
      years: [],
    });
  });
});

describe("loadSpendingSummary 分类 / 账户", () => {
  it("大分类按大分类筛选读取，累计取大分类那一组", async () => {
    const { dependencies, loadGroupSummaries } = createDependencies((input) =>
      input.groupBy === "parentCategory"
        ? [row(parentCategoryId, 5000, 3)]
        : input.groupBy === "year"
          ? [row("2026", 5000, 3)]
          : [row("2026-12", 5000, 3)],
    );

    const summary = await loadSpendingSummary(dependencies, currentLedger, {
      id: parentCategoryId,
      kind: "parentCategory",
    });

    expect(summary).toMatchObject({ expense: "5000", transactionCount: 3 });
    for (const [input] of loadGroupSummaries.mock.calls) {
      expect(input).toMatchObject({ parentCategoryId, recordType: "all" });
      expect(input.merchantId).toBeUndefined();
    }
  });

  it("账户的累计用各年（账本币种）合计相加，最近一笔取账户那一组", async () => {
    const { dependencies } = createDependencies((input) => {
      if (input.groupBy === "account") {
        // 按账户分组是账户币种，不用它的金额。
        return [
          {
            ...row(accountId, 99, 9, "2026-12-30T00:00:00.000Z"),
            group_currency: "USD",
          },
        ];
      }
      if (input.groupBy === "year") {
        return [
          { ...row("2026", 1000.1, 3), income: "300" },
          { ...row("2025", 2000.2, 2), missing_rate_count: 1 },
        ];
      }
      return [row("2026-12", 1000.1, 3)];
    });

    const summary = await loadSpendingSummary(dependencies, currentLedger, {
      id: accountId,
      kind: "account",
    });

    expect(summary).toMatchObject({
      currency: "JPY",
      expense: "3000.3",
      income: "300",
      latestTransactionAt: "2026-12-30T00:00:00.000Z",
      missingRateCount: 1,
      transactionCount: 5,
    });
  });
});

describe("loadSpendingRanking", () => {
  it("按小分类、按商家读出累计收支，去掉无商家", async () => {
    const { dependencies, loadGroupSummaries } = createDependencies((input) =>
      input.groupBy === "category"
        ? [{ ...row("c1", 800, 2), group_label: "午餐" }]
        : [
            { ...row(merchantId, 600, 1), group_label: "吉野家" },
            row("unknown", 50, 1),
          ],
    );

    const ranking = await loadSpendingRanking(dependencies, currentLedger, {
      id: accountId,
      kind: "account",
    });

    expect(ranking).toEqual({
      categories: [
        {
          expense: "800",
          id: "c1",
          income: "0",
          name: "午餐",
          transactionCount: 2,
        },
      ],
      currency: "JPY",
      merchants: [
        {
          expense: "600",
          id: merchantId,
          income: "0",
          name: "吉野家",
          transactionCount: 1,
        },
      ],
    });
    expect(loadGroupSummaries).toHaveBeenCalledWith(
      expect.objectContaining({ accountId, groupBy: "category", offset: 0 }),
    );
    expect(loadGroupSummaries).toHaveBeenCalledWith(
      expect.objectContaining({ accountId, groupBy: "merchant", offset: 0 }),
    );
  });
});

describe("loadMerchantSpendingTotals", () => {
  it("按商家汇总命中的记录，去掉无商家", async () => {
    const { dependencies, loadGroupSummaries } = createDependencies(() => [
      row(merchantId, 3000, 4),
      row("unknown", 500, 1),
    ]);

    const totals = await loadMerchantSpendingTotals(
      dependencies,
      currentLedger,
      { recordType: "all" },
      "7-Eleven",
    );

    expect(totals).toEqual([
      {
        currency: "JPY",
        expense: "3000",
        income: "0",
        merchantId,
        transactionCount: 4,
      },
    ]);
    expect(loadGroupSummaries).toHaveBeenCalledWith(
      expect.objectContaining({ groupBy: "merchant", query: "7-Eleven" }),
    );
  });
});
