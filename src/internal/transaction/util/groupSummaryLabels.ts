import type { TransactionGroupBy } from "internal/transaction/entity/transactionGrouping";
import {
  getUnassignedAccountHolderLabel,
  unassignedAccountHolderId,
} from "internal/transaction/entity/transactionGrouping";
import {
  fromTransactionSpecialStatusStorageValue,
  transactionSpecialStatusLabels,
  transactionSpecialStatusStorageValues,
  type TransactionSpecialStatusStorageValue,
} from "internal/transaction/entity/transactionSpecialStatus";
import { transactionFallbackLabels } from "internal/transaction/util/transactionFallbackLabels";
import { getCategoryDisplayName } from "utils/categorySystemKeys";

type GroupSummaryLabelRow = {
  group_key: string;
  group_label: string | null;
};

const categoryGroupBys: ReadonlySet<TransactionGroupBy> = new Set([
  "category",
  "parentCategory",
]);

/** 按分类分组时要查系统分类（名称按 system_key 翻译）。 */
export function isCategoryGroupBy(groupBy: TransactionGroupBy) {
  return categoryGroupBys.has(groupBy);
}

function isSpecialStatusStorageValue(
  value: string,
): value is TransactionSpecialStatusStorageValue {
  return transactionSpecialStatusStorageValues.some(
    (status) => status === value,
  );
}

function fallbackLabel(groupBy: TransactionGroupBy, key: string) {
  switch (groupBy) {
    case "merchant":
      return transactionFallbackLabels.merchant;
    case "account":
      return transactionFallbackLabels.account;
    case "parentCategory":
      return transactionFallbackLabels.parentCategory;
    case "category":
      return transactionFallbackLabels.subcategory;
    case "member":
      return transactionFallbackLabels.member;
    case "holder":
      return key === unassignedAccountHolderId
        ? getUnassignedAccountHolderLabel()
        : transactionFallbackLabels.holder;
    case "specialStatus":
      return isSpecialStatusStorageValue(key)
        ? transactionSpecialStatusLabels[
            fromTransactionSpecialStatusStorageValue(key)
          ]
        : key;
    default:
      return key;
  }
}

/**
 * 分组汇总的名称（#1148）：数据库只给用户数据里的名称，兜底名称、特殊状态名由这里按界面语言补上；
 * 系统分类按 system_key 翻译（systemKeyById 只含系统分类）。
 */
export function fillGroupSummaryLabels<TRow extends GroupSummaryLabelRow>(
  groupBy: TransactionGroupBy,
  rows: readonly TRow[],
  systemKeyById: ReadonlyMap<string, string> = new Map(),
): (TRow & { group_label: string })[] {
  return rows.map((row) => {
    const systemKey = systemKeyById.get(row.group_key);
    const label = systemKey
      ? getCategoryDisplayName({
          name: row.group_label ?? "",
          system_key: systemKey,
        })
      : (row.group_label ?? fallbackLabel(groupBy, row.group_key));
    return { ...row, group_label: label };
  });
}
