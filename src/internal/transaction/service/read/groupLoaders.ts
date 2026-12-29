import type { CurrentLedger } from "internal/ledger";
import type { TransactionRecordDbRow } from "internal/db-types";
import type {
  TransactionFilters,
  TransactionGroupBy,
} from "internal/transaction/entity/transactionGrouping";
import { defaultTransactionFilters } from "internal/transaction/entity/transactionGrouping";
import type {
  TransactionGroupPage,
  TransactionMonthPage,
} from "internal/transaction/entity/transactionReadModels";
import type {
  TransactionGroupRepository,
  TransactionGroupSummaryRow,
} from "internal/transaction/repository/transactionRepository";
import {
  buildTransactionGroupSummaryPage,
  isTransactionTimeGroupBy,
} from "internal/transaction/util/transactionListGroups";
import {
  getTransactionTimeGroupInfo,
  type TransactionTimeGroupBy,
} from "internal/transaction/util/transactionListGroupTime";
import type { TransactionTimeGroupViewData } from "internal/transaction/service/read/transactionReadModels";
import {
  getMonthBounds,
  groupTransactionItemsByDate,
  isDateText as isDateKey,
} from "utils/transactions";

import {
  buildTransactionListItemsFromContext,
  loadTransactionGroupLoaderContextForRecords,
  type TransactionReadDependencies,
} from "internal/transaction/service/read/transactionContext";
import {
  hasAccountScopeFilters,
  resolveAccountScope,
} from "internal/transaction/util/grouping/accountScope";
import { getTransactionGroupContextLookups } from "internal/transaction/util/grouping/contextLookups";
import {
  canFilterByRecordFieldsOnly,
  filterTransactionRecords,
  filterTransactionItems,
  filterTransactionItemsForDisplay,
  normalizeTransactionFilters,
} from "internal/transaction/util/grouping/filters";
import { recordMatchesGroup } from "internal/transaction/util/grouping/groupMatching";
import { toSharedPaymentSummary } from "internal/transaction/util/grouping/recordContribution";
import { noMerchantLabel } from "internal/transaction/util/transactionFallbackLabels";
import {
  transactionPageSize,
  type TransactionGroupLoaderContext,
} from "internal/transaction/util/grouping/types";

const transactionRecordScanPageSize = 100;
// 有账户筛选的时间分组逐批读取明细判断命中，一批多读一些以减少往返（不超过 PostgREST max_rows 1000）。
const timeGroupRecordScanPageSize = 500;
// 组内命中只由记录字段（商家、记录人）决定的非时间分组。
const recordFieldGroupByValues = new Set<string>(["merchant", "member"]);
const nonTimeTransactionGroupByValues = new Set<string>([
  "merchant",
  "account",
  "parentCategory",
  "category",
  "member",
  "holder",
  "specialStatus",
]);

const transactionGroupSummaryRpcPageSize = transactionPageSize + 1;

export async function loadStep4TransactionGroupView(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  groupBy: TransactionGroupBy = "month",
  filters: TransactionFilters = defaultTransactionFilters,
): Promise<TransactionTimeGroupViewData> {
  const groupPage = await loadStep4TransactionGroupPage(
    dependencies,
    currentLedger,
    groupBy,
    0,
    filters,
  );
  const initialGroup = groupPage.groups[0] ?? null;
  const shouldExpandInitialGroup = isTransactionTimeGroupBy(groupBy);
  const initialPage =
    shouldExpandInitialGroup && initialGroup
      ? await loadStep4TransactionGroupItemsPage(
          dependencies,
          currentLedger,
          groupBy,
          initialGroup.key,
          0,
          filters,
        )
      : null;

  return {
    groupBy,
    groups: groupPage.groups,
    initialDateGroupsByGroupId:
      initialGroup && initialPage
        ? { [initialGroup.id]: initialPage.groups }
        : {},
    initialExpandedGroupId:
      shouldExpandInitialGroup && initialGroup ? initialGroup.id : null,
    initialNextItemOffsetByGroupId:
      initialGroup && initialPage
        ? { [initialGroup.id]: initialPage.nextOffset }
        : {},
    nextOffset: groupPage.nextOffset,
  };
}

export async function loadStep4TransactionGroupPage(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  groupBy: TransactionGroupBy,
  offset: number,
  filters: TransactionFilters = defaultTransactionFilters,
): Promise<TransactionGroupPage> {
  // 有账户 / 持有人筛选的时间分组按账户份额口径在 TS 汇总：按 transaction_at 倒序时
  // 分组边界严格单调，可以增量分批扫描、只在拿到足够多"已闭合"分组后停止。
  if (
    isTransactionTimeGroupBy(groupBy) &&
    hasAccountScopeFilters(normalizeTransactionFilters(filters))
  ) {
    return loadStep4TimeGroupedTransactionGroupPage(
      dependencies,
      currentLedger,
      groupBy,
      offset,
      filters,
    );
  }

  // 其余分组由 SQL/RPC 聚合完整分组（#1251：时间分组也是），
  // 避免在 loader 中拉取大量交易记录与明细后再做内存聚合。
  return loadStep4SqlGroupedTransactionGroupPage(
    dependencies,
    currentLedger,
    groupBy,
    offset,
    filters,
  );
}

/** 由 SQL/RPC 汇总的分组页；明细搜索（#1275）传入 query，只汇总命中搜索词的记录。 */
export async function loadStep4SqlGroupedTransactionGroupPage(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  groupBy: TransactionGroupBy,
  offset: number,
  filters: TransactionFilters,
  query?: string,
): Promise<TransactionGroupPage> {
  if (
    !isTransactionTimeGroupBy(groupBy) &&
    !nonTimeTransactionGroupByValues.has(groupBy)
  ) {
    throw new Error(`Unsupported transaction group: ${groupBy}`);
  }

  const normalizedFilters = normalizeTransactionFilters(filters);
  const dateBounds = getFilterDateBounds(normalizedFilters);
  const safeOffset = Math.max(0, offset);

  if (dateBounds?.isEmpty) {
    return { groupBy, groups: [], nextOffset: null };
  }

  const pageRows = await dependencies.transactionRepository.loadGroupSummaries({
    accountId: normalizedFilters.accountId,
    categoryId: normalizedFilters.categoryId,
    dateEnd: dateBounds?.endIso,
    dateStart: dateBounds?.startIso,
    groupBy,
    holderId: normalizedFilters.holderId,
    ledgerId: currentLedger.id,
    limit: transactionGroupSummaryRpcPageSize,
    memberId: normalizedFilters.memberId,
    merchantId: normalizedFilters.merchantId,
    offset: safeOffset,
    parentCategoryId: normalizedFilters.parentCategoryId,
    query,
    recordType: normalizedFilters.recordType,
    specialStatuses: normalizedFilters.specialStatuses,
  });
  const groups = pageRows.slice(0, transactionPageSize).map((row) => {
    const sharedPayment = toSharedPaymentSummary({
      filters: normalizedFilters,
      groupBy,
      recordCount: Number(row.shared_payment_record_count ?? 0),
      recordTotalAmount: Number(
        normalizeRpcAmount(row.shared_payment_record_total_amount),
      ),
    });

    return {
      id: row.group_id,
      key: row.group_key,
      label: getSqlGroupLabel(groupBy, row),
      ...(sharedPayment ? { sharedPayment } : {}),
      summary: {
        balance: normalizeRpcAmount(row.balance),
        currency: row.group_currency ?? currentLedger.baseCurrency,
        ...(Number(row.missing_rate_count ?? 0) > 0
          ? { missingRateCount: Number(row.missing_rate_count) }
          : {}),
        expense: normalizeRpcAmount(row.expense),
        income: normalizeRpcAmount(row.income),
      },
      transactionCount: Number(row.transaction_count ?? 0),
    };
  });

  return {
    groupBy,
    groups,
    nextOffset:
      pageRows.length > transactionPageSize
        ? safeOffset + transactionPageSize
        : null,
  };
}

async function loadStep4TimeGroupedTransactionGroupPage(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  groupBy: TransactionTimeGroupBy,
  offset: number,
  filters: TransactionFilters,
): Promise<TransactionGroupPage> {
  const safeOffset = Math.max(0, offset);
  const pageEndGroupIndex = safeOffset + transactionPageSize;
  const dateBounds = getFilterDateBounds(filters);

  if (dateBounds?.isEmpty) {
    return { groupBy, groups: [], nextOffset: null };
  }

  const groupIndexByKey = new Map<string, number>();
  const pageRecords: TransactionRecordDbRow[] = [];
  let scanOffset = 0;

  // 按 transaction_at 倒序扫描时，时间分组按出现顺序排列且互不交叉：
  // 只保留本页分组的记录，多看到 1 个分组即可确定还有下一页。
  // 每批只判断这一批记录，不对已扫描的全部记录重复读取明细。
  while (groupIndexByKey.size <= pageEndGroupIndex) {
    const candidateRecords =
      await dependencies.transactionRepository.listRecords({
        dateEnd: dateBounds?.endIso,
        dateStart: dateBounds?.startIso,
        ledgerId: currentLedger.id,
        limit: timeGroupRecordScanPageSize,
        memberId: filters.memberId,
        merchantId: filters.merchantId,
        offset: scanOffset,
        recordType: filters.recordType,
      });
    if (candidateRecords.length === 0) break;
    scanOffset += candidateRecords.length;

    const candidateContext = await loadTransactionGroupLoaderContextForRecords(
      dependencies,
      currentLedger,
      candidateRecords,
    );
    for (const record of filterTransactionRecords(candidateContext, filters)) {
      const key = getTransactionTimeGroupInfo(
        groupBy,
        record.transaction_at,
      ).key;
      const groupIndex = groupIndexByKey.get(key) ?? groupIndexByKey.size;
      groupIndexByKey.set(key, groupIndex);
      if (groupIndex >= safeOffset && groupIndex < pageEndGroupIndex) {
        pageRecords.push(record);
      }
    }

    if (candidateRecords.length < timeGroupRecordScanPageSize) break;
  }

  // 合计需要本页分组的全部明细，只为本页分组的记录读取一次。
  const pageContext = await loadTransactionGroupLoaderContextForRecords(
    dependencies,
    currentLedger,
    pageRecords,
  );
  const page = buildStep4TransactionGroupPageFromContext(
    pageContext,
    groupBy,
    filters,
  );

  return {
    ...page,
    nextOffset:
      groupIndexByKey.size > pageEndGroupIndex ? pageEndGroupIndex : null,
  };
}

export async function loadStep4TransactionGroupItems(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  groupBy: TransactionGroupBy,
  groupKey: string,
  offset: number,
  filters: TransactionFilters = defaultTransactionFilters,
): Promise<TransactionMonthPage> {
  return loadStep4TransactionGroupItemsPage(
    dependencies,
    currentLedger,
    groupBy,
    groupKey,
    offset,
    filters,
  );
}

function buildStep4TransactionGroupPageFromContext(
  context: TransactionGroupLoaderContext,
  groupBy: TransactionGroupBy,
  filters: TransactionFilters,
): TransactionGroupPage {
  const filteredRecords = filterTransactionRecords(context, filters);
  const filteredRecordIds = new Set(filteredRecords.map((record) => record.id));
  const filteredItems = filterTransactionItems(context, filters).filter(
    (item) => filteredRecordIds.has(item.transaction_record_id),
  );

  return buildTransactionGroupSummaryPage({
    accounts: context.accounts,
    categories: context.categories,
    currency: context.currentLedger.baseCurrency,
    filters: normalizeTransactionFilters(filters),
    groupBy,
    holderIdsByAccountId: context.holderIdsByAccountId,
    items: filteredItems,
    merchants: context.merchants,
    offset: 0,
    pageSize: transactionPageSize,
    payments: context.payments.filter((payment) =>
      filteredRecordIds.has(payment.transaction_record_id),
    ),
    records: filteredRecords,
    recorders: context.recorders,
  });
}

function getSqlGroupLabel(
  groupBy: TransactionGroupBy,
  row: TransactionGroupSummaryRow,
) {
  // 时间分组的名称与 TS 汇总同一函数生成；数据库只返回分组键。
  if (isTransactionTimeGroupBy(groupBy)) {
    return getTransactionTimeGroupInfo(groupBy, row.latest_transaction_at)
      .label;
  }
  // 数据库分组函数把无商家的记录归入 unknown 组（#1143）。
  if (groupBy === "merchant" && row.group_key === "unknown") {
    return noMerchantLabel;
  }
  return row.group_label;
}

export function normalizeRpcAmount(value: number | string | null | undefined) {
  const amount = Number(value ?? 0);

  return Number.isFinite(amount) ? String(amount) : "0";
}

async function loadStep4TransactionGroupItemsPage(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  groupBy: TransactionGroupBy,
  groupKey: string,
  offset: number,
  filters: TransactionFilters,
): Promise<TransactionMonthPage> {
  const safeOffset = Math.max(0, offset);
  const recordDateBounds = mergeDateBounds(
    getTimeGroupDateBounds(groupBy, groupKey),
    getFilterDateBounds(filters),
  );

  if (
    recordDateBounds?.isEmpty ||
    hasRecordLevelConflict(groupBy, groupKey, filters)
  ) {
    return { groups: [], nextOffset: null };
  }

  const fetchedRecords = canMatchGroupByRecordFieldsOnly(groupBy, filters)
    ? await dependencies.transactionRepository.listRecords({
        includeAttachmentCount: true,
        dateEnd: recordDateBounds?.endIso,
        dateStart: recordDateBounds?.startIso,
        groupKeyPushDown: { groupBy, groupKey },
        ledgerId: currentLedger.id,
        limit: transactionPageSize + 1,
        memberId: filters.memberId,
        merchantId: filters.merchantId,
        offset: safeOffset,
        recordType: filters.recordType,
      })
    : await scanGroupRecordsMatchingDetails(
        dependencies,
        currentLedger,
        groupBy,
        groupKey,
        safeOffset,
        filters,
        recordDateBounds,
      );
  const pageRecords = fetchedRecords.slice(0, transactionPageSize);
  const pageContext = await loadTransactionGroupLoaderContextForRecords(
    dependencies,
    currentLedger,
    pageRecords,
  );
  const filteredPageContext = {
    ...pageContext,
    items: filterTransactionItemsForDisplay(pageContext, filters, pageRecords),
  };
  const items = buildTransactionListItemsFromContext(
    pageRecords,
    filteredPageContext,
    filters,
    { groupBy, groupKey },
  );

  // 账户分组展开项的每日小计同样保留账户原币，不能显示账本币种。
  const isAccountGroup = groupBy === "account";
  const dateGroupCurrency = isAccountGroup
    ? (pageContext.accounts.find((account) => account.id === groupKey)
        ?.currency ?? currentLedger.baseCurrency)
    : currentLedger.baseCurrency;
  const dateItems = isAccountGroup
    ? items.map((item) =>
        item.type === "transfer"
          ? item
          : { ...item, converted_amount: item.amount },
      )
    : items;

  return {
    groups: groupTransactionItemsByDate(dateItems, dateGroupCurrency),
    nextOffset:
      fetchedRecords.length > transactionPageSize
        ? safeOffset + transactionPageSize
        : null,
  };
}

/**
 * 分组与筛选都只看记录字段时，数据库按条件过滤后的排序即为组内顺序，
 * 可以直接按 offset 读取一页，不需要从头扫描。
 */
function canMatchGroupByRecordFieldsOnly(
  groupBy: TransactionGroupBy,
  filters: TransactionFilters,
) {
  return (
    canFilterByRecordFieldsOnly(filters) &&
    (isTransactionTimeGroupBy(groupBy) || recordFieldGroupByValues.has(groupBy))
  );
}

/** 需要明细才能判断命中时，从头逐批扫描组内记录，返回本页及下一页的第 1 条。 */
async function scanGroupRecordsMatchingDetails(
  dependencies: TransactionReadDependencies<TransactionGroupRepository>,
  currentLedger: CurrentLedger,
  groupBy: TransactionGroupBy,
  groupKey: string,
  safeOffset: number,
  filters: TransactionFilters,
  recordDateBounds: DateBounds | undefined,
) {
  const targetCount = safeOffset + transactionPageSize + 1;
  const matchingRecords: TransactionRecordDbRow[] = [];
  let scanOffset = 0;

  while (matchingRecords.length < targetCount) {
    const candidateRecords =
      await dependencies.transactionRepository.listRecords({
        includeAttachmentCount: true,
        dateEnd: recordDateBounds?.endIso,
        dateStart: recordDateBounds?.startIso,
        groupKeyPushDown: { groupBy, groupKey },
        ledgerId: currentLedger.id,
        limit: transactionRecordScanPageSize,
        memberId: filters.memberId,
        merchantId: filters.merchantId,
        offset: scanOffset,
        recordType: filters.recordType,
      });
    if (candidateRecords.length === 0) break;

    const candidateContext = await loadTransactionGroupLoaderContextForRecords(
      dependencies,
      currentLedger,
      candidateRecords,
    );
    const filteredRecords = filterTransactionRecords(candidateContext, filters);
    matchingRecords.push(
      ...filterRecordsByGroup(
        candidateContext,
        filteredRecords,
        groupBy,
        groupKey,
        filters,
      ),
    );

    scanOffset += candidateRecords.length;
    if (candidateRecords.length < transactionRecordScanPageSize) break;
  }

  return matchingRecords.slice(safeOffset, targetCount);
}

function filterRecordsByGroup(
  context: TransactionGroupLoaderContext,
  records: TransactionRecordDbRow[],
  groupBy: TransactionGroupBy,
  groupKey: string,
  filters: TransactionFilters,
) {
  const { categoryById, itemsByRecordId, paymentsByRecordId } =
    getTransactionGroupContextLookups(context);
  const accountScope = resolveAccountScope({
    filters: normalizeTransactionFilters(filters),
    holderIdsByAccountId: context.holderIdsByAccountId,
  });

  return records.filter((record) =>
    recordMatchesGroup({
      accountScope,
      categoryById,
      groupBy,
      groupKey,
      holderIdsByAccountId: context.holderIdsByAccountId,
      items: itemsByRecordId.get(record.id) ?? [],
      payments: paymentsByRecordId.get(record.id) ?? [],
      record,
    }),
  );
}

function hasRecordLevelConflict(
  groupBy: TransactionGroupBy,
  groupKey: string,
  filters: TransactionFilters,
) {
  if (groupBy === "merchant" && filters.merchantId) {
    return filters.merchantId !== groupKey;
  }
  if (groupBy === "member" && filters.memberId) {
    return filters.memberId !== groupKey;
  }

  return false;
}

type DateBounds = {
  endIso?: string;
  isEmpty?: boolean;
  startIso?: string;
};

function mergeDateBounds(
  first: DateBounds | undefined,
  second: DateBounds | undefined,
): DateBounds | undefined {
  const startIso = maxIso(first?.startIso, second?.startIso);
  const endIso = minIso(first?.endIso, second?.endIso);

  if (!startIso && !endIso) return undefined;

  return {
    endIso,
    isEmpty: Boolean(startIso && endIso && startIso >= endIso),
    startIso,
  };
}

function getFilterDateBounds(
  filters: TransactionFilters,
): DateBounds | undefined {
  return mergeDateBounds(
    filters.dateFrom && isDateKey(filters.dateFrom)
      ? { startIso: getLocalDateStartUtcIso(filters.dateFrom) }
      : undefined,
    filters.dateTo && isDateKey(filters.dateTo)
      ? {
          endIso: getLocalDateStartUtcIso(addDaysToDateKey(filters.dateTo, 1)),
        }
      : undefined,
  );
}

function getTimeGroupDateBounds(
  groupBy: TransactionGroupBy,
  groupKey: string,
): DateBounds | undefined {
  if (groupBy === "year" && /^\d{4}$/.test(groupKey)) {
    const year = Number(groupKey);
    return {
      endIso: getLocalDateStartUtcIso(`${year + 1}-01-01`),
      startIso: getLocalDateStartUtcIso(`${year}-01-01`),
    };
  }

  const quarterMatch = /^(\d{4})-Q([1-4])$/.exec(groupKey);
  if (groupBy === "quarter" && quarterMatch) {
    const year = Number(quarterMatch[1]);
    const quarter = Number(quarterMatch[2]);
    const startMonth = (quarter - 1) * 3 + 1;
    return {
      endIso: getLocalDateStartUtcIso(formatDateKey(year, startMonth + 3, 1)),
      startIso: getLocalDateStartUtcIso(formatDateKey(year, startMonth, 1)),
    };
  }

  if (groupBy === "month" && /^\d{4}-\d{2}$/.test(groupKey)) {
    return getMonthBounds(groupKey);
  }

  if (groupBy === "week" && isDateKey(groupKey)) {
    return {
      endIso: getLocalDateStartUtcIso(addDaysToDateKey(groupKey, 7)),
      startIso: getLocalDateStartUtcIso(groupKey),
    };
  }

  if (groupBy === "day" && isDateKey(groupKey)) {
    return {
      endIso: getLocalDateStartUtcIso(addDaysToDateKey(groupKey, 1)),
      startIso: getLocalDateStartUtcIso(groupKey),
    };
  }

  return undefined;
}

function getLocalDateStartUtcIso(dateKey: string) {
  return new Date(`${dateKey}T00:00:00+09:00`).toISOString();
}

function addDaysToDateKey(dateKey: string, days: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));

  return formatDateKey(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
  );
}

function formatDateKey(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));

  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function maxIso(left: string | undefined, right: string | undefined) {
  if (!left) return right;
  if (!right) return left;

  return left > right ? left : right;
}

function minIso(left: string | undefined, right: string | undefined) {
  if (!left) return right;
  if (!right) return left;

  return left < right ? left : right;
}
