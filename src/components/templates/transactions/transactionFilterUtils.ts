import type {
  TransactionFilterOptions,
  TransactionFilters,
  TransactionGroupBy,
  TransactionSpecialStatusFilterValue,
} from "types/transactions";

import {
  getMemberFilterLabel,
  recordTypeOptions,
  specialStatusFilterOptions,
} from "./transactionFilterConfig";
import { formatDateRangeLabel } from "./transactionFilterDates";
import { translate } from "i18n/translate";

export function getGroupDisplayLabel(groupBy: TransactionGroupBy) {
  const labelByGroup: Record<TransactionGroupBy, string> = {
    account: translate("transactionUi.transactionFilterUtils.account"),
    category: translate("transactionUi.transactionFilterUtils.category"),
    day: translate("transactionUi.transactionFilterUtils.day"),
    holder: translate("transactionUi.transactionFilterUtils.holder"),
    member: translate("transactionUi.transactionFilterUtils.member", {
      memberFilterLabel: getMemberFilterLabel(),
    }),
    merchant: translate("transactionUi.transactionFilterUtils.merchant"),
    month: translate("transactionUi.transactionFilterUtils.month"),
    parentCategory: translate(
      "transactionUi.transactionFilterUtils.parentCategory",
    ),
    quarter: translate("transactionUi.transactionFilterUtils.quarter"),
    week: translate("transactionUi.transactionFilterUtils.week"),
    year: translate("transactionUi.transactionFilterUtils.year"),
    specialStatus: translate(
      "transactionUi.transactionFilterUtils.specialStatus",
    ),
  };

  return labelByGroup[groupBy];
}

export function hasActiveTransactionFilters(filters: TransactionFilters) {
  return (
    filters.recordType !== "all" ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    Boolean(filters.merchantId) ||
    Boolean(filters.accountId) ||
    Boolean(filters.holderId) ||
    Boolean(filters.parentCategoryId) ||
    Boolean(filters.categoryId) ||
    Boolean(filters.memberId) ||
    Boolean(filters.specialStatuses?.length)
  );
}

/** 明细页条件标签（#1310）：每个标签可以单独去掉。 */
export type TransactionActiveFilterChip = {
  key: TransactionActiveFilterKey;
  label: string;
  /** 分类图标 key（分类标签显示图标）。 */
  iconName?: string | null;
  /** 商家 / 账户标签显示头像。 */
  avatar?: { iconUrl: string | null; kind: "account" | "merchant"; id: string };
};

export type TransactionActiveFilterKey =
  | "accountId"
  | "category"
  | "date"
  | "groupBy"
  | "holderId"
  | "memberId"
  | "merchantId"
  | "recordType"
  | `specialStatus:${TransactionSpecialStatusFilterValue}`;

export function buildActiveFilterChips(
  filters: TransactionFilters,
  filterOptions: TransactionFilterOptions,
  groupBy: TransactionGroupBy = "month",
): TransactionActiveFilterChip[] {
  const chips: TransactionActiveFilterChip[] = [];
  const recordTypeLabel = recordTypeOptions.find(
    (option) => option.value === filters.recordType,
  )?.label;

  if (filters.recordType !== "all" && recordTypeLabel) {
    chips.push({ key: "recordType", label: recordTypeLabel });
  }
  if (filters.dateFrom || filters.dateTo) {
    chips.push({ key: "date", label: formatDateRangeLabel(filters) });
  }
  const merchant = filterOptions.merchants.find(
    (item) => item.id === filters.merchantId,
  );
  if (merchant) {
    chips.push({
      avatar: { iconUrl: merchant.icon_url, id: merchant.id, kind: "merchant" },
      key: "merchantId",
      label: merchant.name,
    });
  }
  const category = findCategoryOption(filterOptions, filters);
  if (category) {
    chips.push({
      iconName: category.iconName ?? null,
      key: "category",
      label: formatCategoryLabel(category),
    });
  }
  const account = filterOptions.accounts.find(
    (item) => item.id === filters.accountId,
  );
  if (account) {
    chips.push({
      avatar: {
        iconUrl: account.icon_url ?? null,
        id: account.id,
        kind: "account",
      },
      key: "accountId",
      label: account.name,
    });
  }
  pushNamedChip(chips, filterOptions.holders, filters.holderId, "holderId");
  pushNamedChip(chips, filterOptions.members, filters.memberId, "memberId");
  for (const value of filters.specialStatuses ?? []) {
    const label = specialStatusFilterOptions.find(
      (option) => option.value === value,
    )?.label;
    if (label) chips.push({ key: `specialStatus:${value}`, label });
  }
  if (groupBy !== "month") {
    chips.push({ key: "groupBy", label: getGroupDisplayLabel(groupBy) });
  }

  return chips;
}

/** 去掉一个条件标签后的筛选；分组标签由调用方恢复成按月。 */
export function removeActiveFilter(
  filters: TransactionFilters,
  key: Exclude<TransactionActiveFilterKey, "groupBy">,
): TransactionFilters {
  if (key === "recordType") return { ...filters, recordType: "all" };
  if (key === "date") {
    return { ...filters, dateFrom: undefined, dateTo: undefined };
  }
  if (key === "category") {
    return { ...filters, categoryId: undefined, parentCategoryId: undefined };
  }
  if (key.startsWith("specialStatus:")) {
    const value = key.slice("specialStatus:".length);
    const specialStatuses = filters.specialStatuses?.filter(
      (status) => status !== value,
    );
    return {
      ...filters,
      specialStatuses: specialStatuses?.length ? specialStatuses : undefined,
    };
  }
  return { ...filters, [key]: undefined };
}

/** 筛选里选中的分类（小分类优先，其次大分类）。 */
export function findCategoryOption(
  filterOptions: TransactionFilterOptions,
  filters: Pick<TransactionFilters, "categoryId" | "parentCategoryId">,
) {
  const selectedId = filters.categoryId ?? filters.parentCategoryId;
  if (!selectedId) return undefined;
  return filterOptions.categories.find((item) => item.id === selectedId);
}

export function formatCategoryLabel(category: {
  name: string;
  parentName: string | null;
}) {
  return category.parentName
    ? `${category.parentName} / ${category.name}`
    : category.name;
}

export function serializeTransactionFilters(filters: TransactionFilters) {
  return [
    filters.recordType,
    filters.dateFrom ?? "",
    filters.dateTo ?? "",
    filters.merchantId ?? "",
    filters.accountId ?? "",
    filters.holderId ?? "",
    filters.parentCategoryId ?? "",
    filters.categoryId ?? "",
    filters.memberId ?? "",
    [...(filters.specialStatuses ?? [])].sort().join(","),
  ].join(":");
}

function pushNamedChip(
  chips: TransactionActiveFilterChip[],
  options: { id: string; name: string }[],
  selectedId: string | undefined,
  key: "holderId" | "memberId",
) {
  const option = options.find((item) => item.id === selectedId);
  if (option) chips.push({ key, label: option.name });
}
