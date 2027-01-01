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
import { toTokyoMonth } from "utils/tokyoMonth";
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
  // 月份合计与不分月的第一页同时读取；第一页同时给出总笔数和最新一个月的开头几笔，
  // 多数情况下不用等月份合计回来后再单独读一次最新月份。
  const [groupPage, firstPage] = await Promise.all([
    loadTransactionSearchGroupPage(dependencies, currentLedger, query, 0),
    loadFilteredTransactionPage(
      dependencies,
      currentLedger,
      { offset: 0, query, scope: "records" },
      defaultTransactionFilters,
    ),
  ]);
  const initialGroup = groupPage.groups[0] ?? null;
  const initialPage = initialGroup
    ? (takeFirstMonthPage(
        firstPage,
        initialGroup.key,
        currentLedger.baseCurrency,
      ) ??
      (await loadTransactionSearchGroupItems(
        dependencies,
        currentLedger,
        query,
        initialGroup.key,
        0,
      )))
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
    totalCount: firstPage.totalCount,
  };
}

/**
 * 不分月的第一页与按月第一页排序相同：最新一个月的记录一定排在最前面。
 * 本页全在该月时，该月的下一页从同一位置继续；本页已出现更早的月份，说明该月已读完。
 * 有记录没装载出来（与命中数对不上）时交给按月读取，返回 null。
 */
function takeFirstMonthPage(
  page: Awaited<ReturnType<typeof loadFilteredTransactionPage>>,
  monthKey: string,
  baseCurrency: string,
): TransactionMonthPage | null {
  if (page.items.length !== page.entries.length) return null;
  const monthItems = page.items.filter(
    (item) => toTokyoMonth(item.transaction_at) === monthKey,
  );
  if (monthItems.length === 0) return null;
  const monthComplete = monthItems.length < page.items.length;
  return {
    groups: groupTransactionItemsByDate(monthItems, baseCurrency),
    nextOffset: monthComplete ? null : page.nextOffset,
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
