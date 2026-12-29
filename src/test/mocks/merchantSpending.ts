import type {
  MerchantSpendingSummary,
  MerchantSpendingTotal,
} from "types/transactions";

const monthlyExpense = [
  9820, 11240, 8650, 12980, 10310, 9470, 14820, 13260, 9940, 11780, 10620, 7880,
];

/** 商家消费详情（#1502）的测试 / Storybook 数据：2025 年 3 月开始记，2026 年每月都有。 */
export function createMerchantSpendingSummary(
  overrides: Partial<MerchantSpendingSummary> = {},
): MerchantSpendingSummary {
  return {
    currency: "JPY",
    expense: "340028",
    firstMonthKey: "2025-03",
    income: "0",
    latestTransactionAt: "2026-12-28T01:00:00.000Z",
    missingRateCount: 0,
    monthSpan: 22,
    months: monthlyExpense.map((expense, index) => ({
      expense: String(expense),
      income: "0",
      key: `2026-${String(index + 1).padStart(2, "0")}`,
      transactionCount: 6 + (index % 5),
    })),
    transactionCount: 312,
    year: 2026,
    years: [2026, 2025],
    ...overrides,
  };
}

export function createMerchantSpendingTotal(
  overrides: Partial<MerchantSpendingTotal> = {},
): MerchantSpendingTotal {
  return {
    currency: "JPY",
    expense: "340028",
    income: "0",
    merchantId: "00000000-0000-4000-8000-000000001001",
    transactionCount: 312,
    ...overrides,
  };
}
