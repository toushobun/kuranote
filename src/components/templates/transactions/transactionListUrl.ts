import { routePaths } from "config/paths";
import { getTransactionListReturnTo } from "lib/navigation/transactionReturnTo";
import {
  defaultTransactionFilters,
  type TransactionFilterRecordType,
  type TransactionFilters,
  type TransactionGroupBy,
} from "types/transactions";
import { isUuid } from "utils/formData";
import { isDateText } from "utils/transactions";

import {
  otherGroupOptions,
  recordTypeOptions,
  specialStatusFilterOptions,
  timeGroupOptions,
} from "./transactionFilterConfig";
import { serializeTransactionFilters } from "./transactionFilterUtils";

/**
 * 明细页的分组与筛选写进网址（#1279）：从记录页返回时按网址恢复。
 * 网址参数来自客户端，服务端读取时按白名单重新校验。
 */
export type TransactionListDisplaySettings = {
  filters: TransactionFilters;
  groupBy: TransactionGroupBy;
  /** 从统计页点进来时的返回目标（#1337），只接受统计页。 */
  returnTo?: string;
};

type TransactionListSearchParams = Record<
  string,
  string | string[] | undefined
>;

const defaultGroupBy: TransactionGroupBy = "month";
// 持有人筛选可以选「未指定持有人」（与 unassignedAccountHolderId 一致）。
const unassignedHolderId = "none";

const paramKeys = {
  accountId: "account",
  categoryId: "category",
  dateFrom: "from",
  dateTo: "to",
  groupBy: "group",
  holderId: "holder",
  memberId: "member",
  merchantId: "merchant",
  parentCategoryId: "parentCategory",
  recordType: "type",
  returnTo: "returnTo",
  specialStatuses: "status",
} as const;

const uuidFilterKeys = [
  "accountId",
  "categoryId",
  "memberId",
  "merchantId",
  "parentCategoryId",
] as const;

const groupByValues = new Set<string>(
  [...timeGroupOptions, ...otherGroupOptions].map((option) => option.value),
);
const recordTypeValues = new Set<string>(
  recordTypeOptions.map((option) => option.value),
);
const specialStatusValues = new Set<string>(
  specialStatusFilterOptions.map((option) => option.value),
);

export function transactionsListHref({
  filters,
  groupBy,
  returnTo,
}: TransactionListDisplaySettings) {
  const searchParams = new URLSearchParams();
  if (groupBy !== defaultGroupBy) {
    searchParams.set(paramKeys.groupBy, groupBy);
  }
  if (filters.recordType !== defaultTransactionFilters.recordType) {
    searchParams.set(paramKeys.recordType, filters.recordType);
  }
  for (const key of [
    "dateFrom",
    "dateTo",
    "holderId",
    ...uuidFilterKeys,
  ] as const) {
    const value = filters[key];
    if (value) searchParams.set(paramKeys[key], value);
  }
  if (filters.specialStatuses?.length) {
    searchParams.set(
      paramKeys.specialStatuses,
      filters.specialStatuses.join(","),
    );
  }

  if (returnTo) searchParams.set(paramKeys.returnTo, returnTo);

  const query = searchParams.toString();
  return query
    ? `${routePaths.transactions}?${query}`
    : routePaths.transactions;
}

export function parseTransactionListDisplaySettings(
  searchParams: TransactionListSearchParams,
): TransactionListDisplaySettings {
  const read = (key: string) => {
    const value = searchParams[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
  };
  const groupBy = read(paramKeys.groupBy);
  const recordType = read(paramKeys.recordType);
  const filters: TransactionFilters = {
    recordType:
      recordType && recordTypeValues.has(recordType)
        ? (recordType as TransactionFilterRecordType)
        : defaultTransactionFilters.recordType,
  };

  for (const key of ["dateFrom", "dateTo"] as const) {
    const value = read(paramKeys[key]);
    if (value && isDateText(value)) filters[key] = value;
  }
  for (const key of uuidFilterKeys) {
    const value = read(paramKeys[key]);
    if (value && isUuid(value)) filters[key] = value;
  }
  const holderId = read(paramKeys.holderId);
  if (holderId && (holderId === unassignedHolderId || isUuid(holderId))) {
    filters.holderId = holderId;
  }
  const specialStatuses = [
    ...new Set(
      (read(paramKeys.specialStatuses) ?? "")
        .split(",")
        .filter((value) => specialStatusValues.has(value)),
    ),
  ] as NonNullable<TransactionFilters["specialStatuses"]>;
  if (specialStatuses.length > 0) filters.specialStatuses = specialStatuses;

  return {
    filters,
    groupBy:
      groupBy && groupByValues.has(groupBy)
        ? (groupBy as TransactionGroupBy)
        : defaultGroupBy,
    returnTo: getTransactionListReturnTo(read(paramKeys.returnTo)) ?? undefined,
  };
}

/**
 * 浏览器后退（iPhone 左边缘右滑）回到明细页时，网址里的分组 / 筛选与页面数据是否不一致（#1431）。
 * 改筛选只换网址（replaceListUrl），后退时 Next 用换网址前的页面缓存显示，列表会是改之前的内容；
 * 不一致时返回网址里的设置，由页面按它重新读取。不在明细页（如测试环境）时返回 null。
 */
export function readStaleTransactionListUrlSettings(
  current: Pick<TransactionListDisplaySettings, "filters" | "groupBy">,
): TransactionListDisplaySettings | null {
  if (typeof window === "undefined") return null;
  if (window.location.pathname !== routePaths.transactions) return null;
  const settings = parseTransactionListDisplaySettings(
    Object.fromEntries(new URLSearchParams(window.location.search)),
  );
  const matches =
    settings.groupBy === current.groupBy &&
    serializeTransactionFilters(settings.filters) ===
      serializeTransactionFilters(current.filters);
  return matches ? null : settings;
}
