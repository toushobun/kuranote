import type { SpendingSubject } from "internal/transaction/entity/spending";
import type { TransactionFilters } from "internal/transaction/entity/transactionGrouping";

/** 消费详情页对象对应的明细筛选条件：累计、每月金额、排行、明细列表都用它。 */
export function getSpendingSubjectFilters(
  subject: SpendingSubject,
): TransactionFilters {
  const filters: TransactionFilters = { recordType: "all" };
  if (subject.kind === "merchant") filters.merchantId = subject.id;
  if (subject.kind === "parentCategory") filters.parentCategoryId = subject.id;
  if (subject.kind === "category") filters.categoryId = subject.id;
  if (subject.kind === "account") filters.accountId = subject.id;
  return filters;
}
