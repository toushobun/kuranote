import { serverFallbackTimeZone } from "config/dateTime";
import type {
  CategorySummaryDbRow,
  TransactionItemDbRow,
  TransactionRecordDbRow,
} from "internal/db-types";
import type { TransactionFilters } from "internal/transaction/entity/transactionGrouping";
import {
  toTransactionSpecialStatusStorageValue,
  transactionSpecialStatuses,
} from "internal/transaction/entity/transactionSpecialStatus";
import { defaultTransactionFilters } from "internal/transaction/entity/transactionGrouping";
import { getTransactionRecordCategoryType } from "internal/transaction/util/transactionAmountHelpers";
import {
  getDateKeyInTimeZone,
  isDateText as isDateKey,
} from "utils/transactions";

import { resolveAccountScope } from "internal/transaction/util/grouping/accountScope";
import { getTransactionGroupContextLookups } from "internal/transaction/util/grouping/contextLookups";
import {
  isTransferFeeItem,
  matchesParentCategory,
} from "internal/transaction/util/grouping/groupMatching";
import { listRecordAccountMovements } from "internal/transaction/util/grouping/recordAccounts";
import type { TransactionGroupLoaderContext } from "internal/transaction/util/grouping/types";

export function filterTransactionRecords(
  context: TransactionGroupLoaderContext,
  filters: TransactionFilters,
) {
  const normalizedFilters = normalizeTransactionFilters(filters);
  const lookups = getTransactionGroupContextLookups(context);
  const { categoryById, itemsByRecordId, paymentsByRecordId } = lookups;
  const accountScope = resolveAccountScope({
    filters: normalizedFilters,
    holderIdsByAccountId: context.holderIdsByAccountId,
  });

  return context.records.filter((record) => {
    const recordItems = itemsByRecordId.get(record.id) ?? [];
    const matchingItems = filterItems(
      recordItems,
      categoryById,
      normalizedFilters,
    );

    if (!matchesDateRange(record, normalizedFilters)) return false;
    if (
      !matchesRecordType(record, recordItems, categoryById, normalizedFilters)
    ) {
      return false;
    }
    if (
      normalizedFilters.merchantId &&
      record.merchant_id !== normalizedFilters.merchantId
    ) {
      return false;
    }
    if (
      normalizedFilters.memberId &&
      record.created_by !== normalizedFilters.memberId
    ) {
      return false;
    }
    if (
      accountScope &&
      !listRecordAccountMovements(
        record,
        recordItems,
        paymentsByRecordId.get(record.id) ?? [],
      ).some((movement) => accountScope(movement.accountId))
    ) {
      return false;
    }
    const hasItemFilters = hasNonAccountItemFilters(normalizedFilters);
    if (hasItemFilters && matchingItems.length === 0) return false;

    // 支出筛选 + 账户范围只归属手续费的转出账户，不归属到账账户。
    if (
      record.type === "transfer" &&
      accountScope !== null &&
      (hasItemFilters || normalizedFilters.recordType === "expense") &&
      !matchingItems.some(
        (item) =>
          isTransferFeeItem(record, item, categoryById) &&
          item.account_id !== null &&
          accountScope(item.account_id),
      )
    ) {
      return false;
    }

    return true;
  });
}

export function filterTransactionItems(
  context: TransactionGroupLoaderContext,
  filters: TransactionFilters,
) {
  const normalizedFilters = normalizeTransactionFilters(filters);
  const { categoryById } = getTransactionGroupContextLookups(context);
  return filterItems(context.items, categoryById, normalizedFilters);
}

/**
 * 筛选决定转账是否命中，但构建行时必须保留转出和到账本金明细，
 * 否则按手续费分类筛选会丢失账户名、转账金额和到账金额。
 */
export function filterTransactionItemsForDisplay(
  context: TransactionGroupLoaderContext,
  filters: TransactionFilters,
  records: readonly TransactionRecordDbRow[],
) {
  const matched = new Set(filterTransactionItems(context, filters));
  const recordIds = new Set(records.map((record) => record.id));
  const transferIds = new Set(
    records
      .filter((record) => record.type === "transfer")
      .map((record) => record.id),
  );

  return context.items.filter(
    (item) =>
      recordIds.has(item.transaction_record_id) &&
      (transferIds.has(item.transaction_record_id) || matched.has(item)),
  );
}

export function normalizeTransactionFilters(
  filters: TransactionFilters,
): TransactionFilters {
  return {
    ...defaultTransactionFilters,
    ...filters,
    accountId: normalizeOptionalValue(filters.accountId),
    categoryId: normalizeOptionalValue(filters.categoryId),
    dateFrom: normalizeOptionalValue(filters.dateFrom),
    dateTo: normalizeOptionalValue(filters.dateTo),
    holderId: normalizeOptionalValue(filters.holderId),
    memberId: normalizeOptionalValue(filters.memberId),
    merchantId: normalizeOptionalValue(filters.merchantId),
    parentCategoryId: normalizeOptionalValue(filters.parentCategoryId),
    specialStatuses: normalizeSpecialStatuses(filters.specialStatuses),
  };
}

function normalizeSpecialStatuses(
  values: TransactionFilters["specialStatuses"],
) {
  const validValues = new Set<string>(transactionSpecialStatuses);
  return [...new Set(values ?? [])].filter((value) => validValues.has(value));
}

/**
 * 只靠记录本身的字段（日期、类型、商家、记录人）就能判断是否命中的筛选：
 * 不需要先读取明细、付款与汇率，可以直接按数据库排序分页。
 */
export function canFilterByRecordFieldsOnly(filters: TransactionFilters) {
  const normalizedFilters = normalizeTransactionFilters(filters);

  return (
    !normalizedFilters.accountId &&
    !normalizedFilters.holderId &&
    !hasNonAccountItemFilters(normalizedFilters) &&
    (normalizedFilters.recordType === "all" ||
      normalizedFilters.recordType === "transfer")
  );
}

/**
 * 账户以外的明细级筛选。账户 / 持有人筛选是记录级（付款明细 / 转账明细包含账户集合内的账户即命中），
 * 不剔除明细；这些筛选存在时，命中部分由明细决定。
 */
export function hasNonAccountItemFilters(filters: TransactionFilters) {
  return Boolean(
    filters.parentCategoryId ||
    filters.categoryId ||
    filters.specialStatuses?.length ||
    filters.recordType === "refundableExpense",
  );
}

function filterItems(
  items: TransactionItemDbRow[],
  categoryById: Map<string, CategorySummaryDbRow>,
  filters: TransactionFilters,
) {
  if (!hasNonAccountItemFilters(filters)) return items;

  return items.filter((item) => {
    if (filters.recordType === "refundableExpense") {
      const categoryType = item.category_id
        ? categoryById.get(item.category_id)?.type
        : undefined;
      if (categoryType !== "expense") {
        return false;
      }
    }
    if (
      filters.parentCategoryId &&
      !matchesParentCategory(item, categoryById, filters.parentCategoryId)
    ) {
      return false;
    }
    if (filters.categoryId && item.category_id !== filters.categoryId) {
      return false;
    }
    if (filters.specialStatuses?.length) {
      const itemStatus = item.special_status;
      if (
        !filters.specialStatuses.some(
          (status) =>
            toTransactionSpecialStatusStorageValue(status) === itemStatus,
        )
      ) {
        return false;
      }
    }
    return true;
  });
}

export function normalizeOptionalValue(value: string | undefined) {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
}

function matchesDateRange(
  record: TransactionRecordDbRow,
  filters: TransactionFilters,
) {
  const dateKey = getDateKeyInTimeZone(
    record.transaction_at,
    serverFallbackTimeZone,
  );

  if (
    filters.dateFrom &&
    isDateKey(filters.dateFrom) &&
    dateKey < filters.dateFrom
  ) {
    return false;
  }
  if (filters.dateTo && isDateKey(filters.dateTo) && dateKey > filters.dateTo) {
    return false;
  }

  return true;
}

function matchesRecordType(
  record: TransactionRecordDbRow,
  items: TransactionItemDbRow[],
  categoryById: Map<string, CategorySummaryDbRow>,
  filters: TransactionFilters,
) {
  if (filters.recordType === "all") return true;
  if (filters.recordType === "transfer") return record.type === "transfer";
  if (record.type === "transfer") {
    return (
      filters.recordType === "expense" &&
      items.some((item) => isTransferFeeItem(record, item, categoryById))
    );
  }
  if (record.type !== "normal") return false;
  if (filters.recordType === "refundableExpense") {
    return items.some((item) => {
      const categoryType = item.category_id
        ? categoryById.get(item.category_id)?.type
        : undefined;
      return categoryType === "expense";
    });
  }

  return (
    getTransactionRecordCategoryType(items, categoryById) === filters.recordType
  );
}
