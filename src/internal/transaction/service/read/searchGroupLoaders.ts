import type { CurrentLedger } from "internal/ledger";
import { defaultTransactionFilters } from "internal/transaction/entity/transactionGrouping";
import type {
  TransactionGroupPage,
  TransactionMonthPage,
  TransactionSearchView,
} from "internal/transaction/entity/transactionReadModels";
import type { TransactionGroupRepository } from "internal/transaction/repository/transactionRepository";
import { loadFilteredTransactionPage } from "internal/transaction/service/read/filteredTransactionPage";
import { loadStep4SqlGroupedTransactionGroupPage } from "internal/transaction/service/read/groupLoaders";
import type { TransactionReadDependencies } from "internal/transaction/service/read/transactionContext";
import { groupTransactionItemsByDate } from "utils/transactions";

const monthKeyPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * 明细搜索结果（#1275）：与明细列表一样按月份分组，第一个月默认展开。
 * 月份合计只汇总命中搜索词的记录；query 需已规范化且不为空。
 */
export async function loadTransactionSearchView(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  query: string,
): Promise<TransactionSearchView> {
  const [groupPage, countPage] = await Promise.all([
    loadTransactionSearchGroupPage(dependencies, currentLedger, query, 0),
    dependencies.transactionRepository.loadFilteredPage({
      ledgerId: currentLedger.id,
      offset: 0,
      query,
      scope: "records",
    }),
  ]);
  const initialGroup = groupPage.groups[0] ?? null;
  const initialPage = initialGroup
    ? await loadTransactionSearchGroupItems(
        dependencies,
        currentLedger,
        query,
        initialGroup.key,
        0,
      )
    : null;

  return {
    groupView: {
      groupBy: "month",
      groups: groupPage.groups,
      initialDateGroupsByGroupId:
        initialGroup && initialPage
          ? { [initialGroup.id]: initialPage.groups }
          : {},
      initialExpandedGroupId: initialGroup?.id ?? null,
      initialNextItemOffsetByGroupId:
        initialGroup && initialPage
          ? { [initialGroup.id]: initialPage.nextOffset }
          : {},
      nextOffset: groupPage.nextOffset,
    },
    totalCount: countPage.totalCount,
  };
}

export function loadTransactionSearchGroupPage(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  query: string,
  offset: number,
): Promise<TransactionGroupPage> {
  return loadStep4SqlGroupedTransactionGroupPage(
    dependencies,
    currentLedger,
    "month",
    offset,
    defaultTransactionFilters,
    query,
  );
}

/** 某个月份内命中搜索词的流水，按日期分组。 */
export async function loadTransactionSearchGroupItems(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  query: string,
  monthKey: string,
  offset: number,
): Promise<TransactionMonthPage> {
  if (!monthKeyPattern.test(monthKey)) return { groups: [], nextOffset: null };

  const page = await loadFilteredTransactionPage(
    dependencies,
    currentLedger,
    { month: monthKey, offset: Math.max(0, offset), query, scope: "records" },
    defaultTransactionFilters,
  );
  return {
    groups: groupTransactionItemsByDate(page.items, currentLedger.baseCurrency),
    nextOffset: page.nextOffset,
  };
}
