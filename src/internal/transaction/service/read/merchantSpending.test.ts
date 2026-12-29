// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CurrentLedger } from "internal/ledger";
import type {
  TransactionGroupRepository,
  TransactionGroupSummaryRow,
} from "internal/transaction/repository/transactionRepository";
import type { TransactionReadDependencies } from "internal/transaction/service/read/transactionContext";

import {
  loadMerchantSpendingSummary,
  loadMerchantSpendingTotals,
} from "./merchantSpending";

const merchantId = "00000000-0000-4000-8000-000000000001";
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

describe("loadMerchantSpendingSummary", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 东京时间 2026-12-29。
    vi.setSystemTime(new Date("2026-12-29T03:00:00.000Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("返回累计、最近一笔、第一笔所在月份与最近一年的 12 个月", async () => {
    const { dependencies } = createDependencies(sampleRows);

    const summary = await loadMerchantSpendingSummary(
      dependencies,
      currentLedger,
      merchantId,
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

    const older = await loadMerchantSpendingSummary(
      dependencies,
      currentLedger,
      merchantId,
      2025,
    );
    const missing = await loadMerchantSpendingSummary(
      dependencies,
      currentLedger,
      merchantId,
      2019,
    );

    expect(older.year).toBe(2025);
    expect(older.months[2].expense).toBe("400");
    expect(older.firstMonthKey).toBe("2025-03");
    expect(missing.year).toBe(2026);
  });

  it("没有记录时金额为 0、没有年份", async () => {
    const { dependencies } = createDependencies(() => []);

    const summary = await loadMerchantSpendingSummary(
      dependencies,
      currentLedger,
      merchantId,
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
