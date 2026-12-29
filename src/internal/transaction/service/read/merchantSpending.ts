import { serverFallbackTimeZone } from "config/dateTime";
import type { CurrentLedger } from "internal/ledger";
import type {
  MerchantSpendingMonth,
  MerchantSpendingSummary,
  MerchantSpendingTotal,
} from "internal/transaction/entity/merchantSpending";
import type { TransactionFilters } from "internal/transaction/entity/transactionGrouping";
import type { TransactionGroupSummaryItem } from "internal/transaction/service/read/transactionReadModels";
import type { TransactionGroupRepository } from "internal/transaction/repository/transactionRepository";
import { getDateKeyInTimeZone } from "utils/transactions";

import {
  loadStep4SqlGroupedTransactionGroupPage,
  normalizeRpcAmount,
} from "./groupLoaders";
import type { TransactionReadDependencies } from "./transactionContext";

type Dependencies = TransactionReadDependencies<TransactionGroupRepository>;

const monthCount = 12;

/**
 * 商家消费详情页（#1502）：累计与所选年份每月的收支。
 * 金额与明细列表的分组合计同一口径（同一个分组函数）。
 */
export async function loadMerchantSpendingSummary(
  dependencies: Dependencies,
  currentLedger: CurrentLedger,
  merchantId: string,
  requestedYear?: number,
): Promise<MerchantSpendingSummary> {
  const filters: TransactionFilters = { merchantId, recordType: "all" };
  const [totalRows, yearPage] = await Promise.all([
    // 按商家汇总只有这一组；直接用分组函数的结果，才拿得到最近一笔的时间。
    dependencies.transactionRepository.loadGroupSummaries({
      groupBy: "merchant",
      ledgerId: currentLedger.id,
      limit: 1,
      merchantId,
      offset: 0,
      recordType: "all",
    }),
    loadStep4SqlGroupedTransactionGroupPage(
      dependencies,
      currentLedger,
      "year",
      0,
      filters,
    ),
  ]);
  const total = totalRows.find((row) => row.group_key === merchantId);
  const years = yearPage.groups
    .map((group) => Number(group.key))
    .filter(Number.isInteger);
  const year =
    requestedYear !== undefined && years.includes(requestedYear)
      ? requestedYear
      : (years[0] ?? currentYear());
  const oldestYear = years.at(-1);

  const [monthGroups, oldestYearMonthGroups] = await Promise.all([
    loadYearMonthGroups(dependencies, currentLedger, merchantId, year),
    oldestYear === undefined || oldestYear === year
      ? null
      : loadYearMonthGroups(
          dependencies,
          currentLedger,
          merchantId,
          oldestYear,
        ),
  ]);
  const firstMonthKey =
    (oldestYearMonthGroups ?? monthGroups).at(-1)?.key ?? null;

  return {
    currency: total?.group_currency ?? currentLedger.baseCurrency,
    expense: normalizeRpcAmount(total?.expense),
    firstMonthKey,
    income: normalizeRpcAmount(total?.income),
    latestTransactionAt: total?.latest_transaction_at ?? null,
    missingRateCount: Number(total?.missing_rate_count ?? 0),
    monthSpan: firstMonthKey
      ? countMonths(firstMonthKey, currentMonthKey())
      : 0,
    months: toYearMonths(year, monthGroups),
    transactionCount: Number(total?.transaction_count ?? 0),
    year,
    years,
  };
}

/** 明细筛选 / 搜索结果里各商家的合计（#1502）；搜索时只汇总命中的记录。 */
export async function loadMerchantSpendingTotals(
  dependencies: Dependencies,
  currentLedger: CurrentLedger,
  filters: TransactionFilters,
  query?: string,
): Promise<MerchantSpendingTotal[]> {
  const page = await loadStep4SqlGroupedTransactionGroupPage(
    dependencies,
    currentLedger,
    "merchant",
    0,
    filters,
    query,
  );
  return page.groups
    .filter((group) => group.key !== "unknown")
    .map((group) => ({
      currency: group.summary.currency,
      expense: group.summary.expense,
      income: group.summary.income,
      merchantId: group.key,
      transactionCount: group.transactionCount,
    }));
}

async function loadYearMonthGroups(
  dependencies: Dependencies,
  currentLedger: CurrentLedger,
  merchantId: string,
  year: number,
): Promise<TransactionGroupSummaryItem[]> {
  const page = await loadStep4SqlGroupedTransactionGroupPage(
    dependencies,
    currentLedger,
    "month",
    0,
    {
      dateFrom: `${year}-01-01`,
      dateTo: `${year}-12-31`,
      merchantId,
      recordType: "all",
    },
  );
  return page.groups;
}

function toYearMonths(
  year: number,
  groups: readonly TransactionGroupSummaryItem[],
): MerchantSpendingMonth[] {
  const groupByKey = new Map(groups.map((group) => [group.key, group]));
  return Array.from({ length: monthCount }, (_, index) => {
    const key = `${year}-${String(index + 1).padStart(2, "0")}`;
    const group = groupByKey.get(key);
    return {
      expense: group?.summary.expense ?? "0",
      income: group?.summary.income ?? "0",
      key,
      transactionCount: group?.transactionCount ?? 0,
    };
  });
}

function currentMonthKey() {
  return getDateKeyInTimeZone(
    new Date().toISOString(),
    serverFallbackTimeZone,
  ).slice(0, 7);
}

function currentYear() {
  return Number(currentMonthKey().slice(0, 4));
}

/** 两个 `YYYY-MM` 之间（含两端）的月数，至少 1。 */
function countMonths(fromKey: string, toKey: string) {
  const toIndex = (key: string) =>
    Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7));
  return Math.max(1, toIndex(toKey) - toIndex(fromKey) + 1);
}
