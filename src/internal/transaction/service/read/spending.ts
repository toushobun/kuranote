import { serverFallbackTimeZone } from "config/dateTime";
import type { CurrentLedger } from "internal/ledger";
import type {
  MerchantSpendingTotal,
  SpendingMonth,
  SpendingRanking,
  SpendingRankingEntry,
  SpendingSubject,
  SpendingSummary,
} from "internal/transaction/entity/spending";
import type { TransactionFilters } from "internal/transaction/entity/transactionGrouping";
import type { TransactionGroupSummaryItem } from "internal/transaction/service/read/transactionReadModels";
import type {
  TransactionGroupRepository,
  TransactionGroupSummaryRow,
} from "internal/transaction/repository/transactionRepository";
import { getSpendingSubjectFilters } from "internal/transaction/util/spendingSubject";
import { getDateKeyInTimeZone } from "utils/transactions";

import {
  loadStep4SqlGroupedTransactionGroupPage,
  normalizeRpcAmount,
} from "./groupLoaders";
import type { TransactionReadDependencies } from "./transactionContext";

type Dependencies = TransactionReadDependencies<TransactionGroupRepository>;

const monthCount = 12;
/** 排行一次读出的分组上限（一个大分类 / 账户下的小分类、商家数）。 */
const rankingGroupLimit = 500;

/**
 * 消费详情页（#1502 商家、#1528 分类 / 账户）：累计与所选年份每月的收支。
 * 金额与明细列表的分组合计同一口径（同一个分组函数）。
 */
export async function loadSpendingSummary(
  dependencies: Dependencies,
  currentLedger: CurrentLedger,
  subject: SpendingSubject,
  requestedYear?: number,
): Promise<SpendingSummary> {
  const filters = getSpendingSubjectFilters(subject);
  const [totalRows, yearPage] = await Promise.all([
    // 按对象本身分组只有这一组；直接用分组函数的结果，才拿得到最近一笔的时间。
    dependencies.transactionRepository.loadGroupSummaries({
      ...toRepositoryFilters(filters),
      groupBy: subject.kind,
      ledgerId: currentLedger.id,
      limit: 1,
      offset: 0,
    }),
    loadStep4SqlGroupedTransactionGroupPage(
      dependencies,
      currentLedger,
      "year",
      0,
      filters,
    ),
  ]);
  const totalRow = totalRows.find((row) => row.group_key === subject.id);
  const years = yearPage.groups
    .map((group) => Number(group.key))
    .filter(Number.isInteger);
  const year =
    requestedYear !== undefined && years.includes(requestedYear)
      ? requestedYear
      : (years[0] ?? currentYear());
  const oldestYear = years.at(-1);

  const [monthGroups, oldestYearMonthGroups] = await Promise.all([
    loadYearMonthGroups(dependencies, currentLedger, filters, year),
    oldestYear === undefined || oldestYear === year
      ? null
      : loadYearMonthGroups(dependencies, currentLedger, filters, oldestYear),
  ]);
  const firstMonthKey =
    (oldestYearMonthGroups ?? monthGroups).at(-1)?.key ?? null;
  const total =
    subject.kind === "account"
      ? sumYearGroups(yearPage.groups, currentLedger.baseCurrency)
      : toTotal(totalRow, currentLedger.baseCurrency);

  return {
    ...total,
    firstMonthKey,
    latestTransactionAt: totalRow?.latest_transaction_at ?? null,
    monthSpan: firstMonthKey
      ? countMonths(firstMonthKey, currentMonthKey())
      : 0,
    months: toYearMonths(year, monthGroups),
    year,
    years,
  };
}

/** 消费详情页排行（#1528）：累计按小分类、按商家的收支，金额大的在前由页面排。 */
export async function loadSpendingRanking(
  dependencies: Dependencies,
  currentLedger: CurrentLedger,
  subject: SpendingSubject,
): Promise<SpendingRanking> {
  const filters = toRepositoryFilters(getSpendingSubjectFilters(subject));
  const [categoryRows, merchantRows] = await Promise.all(
    (["category", "merchant"] as const).map((groupBy) =>
      dependencies.transactionRepository.loadGroupSummaries({
        ...filters,
        groupBy,
        ledgerId: currentLedger.id,
        limit: rankingGroupLimit,
        offset: 0,
      }),
    ),
  );
  return {
    categories: categoryRows.map(toRankingEntry),
    currency: currentLedger.baseCurrency,
    // 数据库分组函数把无商家的记录归入 unknown 组（#1143），排行里不列。
    merchants: merchantRows
      .filter((row) => row.group_key !== "unknown")
      .map(toRankingEntry),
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
  filters: TransactionFilters,
  year: number,
): Promise<TransactionGroupSummaryItem[]> {
  const page = await loadStep4SqlGroupedTransactionGroupPage(
    dependencies,
    currentLedger,
    "month",
    0,
    { ...filters, dateFrom: `${year}-01-01`, dateTo: `${year}-12-31` },
  );
  return page.groups;
}

function toRepositoryFilters(filters: TransactionFilters) {
  return {
    accountId: filters.accountId,
    categoryId: filters.categoryId,
    merchantId: filters.merchantId,
    parentCategoryId: filters.parentCategoryId,
    recordType: filters.recordType,
  };
}

function toTotal(
  row: TransactionGroupSummaryRow | undefined,
  baseCurrency: string,
) {
  return {
    currency: row?.group_currency ?? baseCurrency,
    expense: normalizeRpcAmount(row?.expense),
    income: normalizeRpcAmount(row?.income),
    missingRateCount: Number(row?.missing_rate_count ?? 0),
    transactionCount: Number(row?.transaction_count ?? 0),
  };
}

/**
 * 账户的累计用各年合计相加：按账户分组的金额是账户币种，
 * 每月金额与明细列表是账本币种，相加后与每月金额同一币种。
 */
function sumYearGroups(
  groups: readonly TransactionGroupSummaryItem[],
  baseCurrency: string,
) {
  return {
    currency: groups[0]?.summary.currency ?? baseCurrency,
    expense: sumAmounts(groups.map((group) => group.summary.expense)),
    income: sumAmounts(groups.map((group) => group.summary.income)),
    missingRateCount: groups.reduce(
      (sum, group) => sum + (group.summary.missingRateCount ?? 0),
      0,
    ),
    transactionCount: groups.reduce(
      (sum, group) => sum + group.transactionCount,
      0,
    ),
  };
}

function sumAmounts(amounts: readonly string[]) {
  const sum = amounts.reduce((total, amount) => total + Number(amount), 0);
  // 小数金额相加后去掉浮点误差。
  return normalizeRpcAmount(Number(sum.toFixed(6)));
}

function toRankingEntry(row: TransactionGroupSummaryRow): SpendingRankingEntry {
  return {
    expense: normalizeRpcAmount(row.expense),
    id: row.group_key,
    income: normalizeRpcAmount(row.income),
    name: row.group_label,
    transactionCount: Number(row.transaction_count ?? 0),
  };
}

function toYearMonths(
  year: number,
  groups: readonly TransactionGroupSummaryItem[],
): SpendingMonth[] {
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
