import type { MerchantEntryHistoryRecord } from "internal/transaction/entity/merchantEntryHistory";
import type { MerchantEntrySuggestions } from "internal/transaction/schema";
import {
  automaticCategoryMinimumRecordCount,
  automaticCategoryRecordRatio,
  frequentAmountLimit,
  frequentAmountMinimumOccurrenceCount,
  recommendedAccountLimit,
} from "internal/transaction/service/read/recentUsage";
export function buildMerchantEntrySuggestions(
  records: readonly MerchantEntryHistoryRecord[],
): MerchantEntrySuggestions {
  const accountCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  // 每个小分类在各笔记录里出现几条 → 出现过该条数的记录数；Map 按首次出现（最新记录）排序。
  const categoryItemCounts = new Map<string, Map<number, number>>();
  const amountGroups = new Map<
    string,
    { categoryId: string; currency: string; counts: Map<string, number> }
  >();
  for (const record of records) {
    for (const id of new Set(
      record.payments.filter((p) => !p.isArchived).map((p) => p.accountId),
    )) {
      accountCounts.set(id, (accountCounts.get(id) ?? 0) + 1);
    }
    const itemCounts = new Map<string, number>();
    for (const item of record.items)
      itemCounts.set(
        item.categoryId,
        (itemCounts.get(item.categoryId) ?? 0) + 1,
      );
    for (const [id, itemCount] of itemCounts) {
      categoryCounts.set(id, (categoryCounts.get(id) ?? 0) + 1);
      const counts = categoryItemCounts.get(id) ?? new Map<number, number>();
      counts.set(itemCount, (counts.get(itemCount) ?? 0) + 1);
      categoryItemCounts.set(id, counts);
    }
    // 多账户付款只允许同币种；归档状态不影响历史金额的币种。
    const currency = record.payments[0]?.currency;
    if (!currency) continue;
    for (const item of record.items) {
      const key = `${item.categoryId}:${currency}`;
      const group = amountGroups.get(key) ?? {
        categoryId: item.categoryId,
        currency,
        counts: new Map<string, number>(),
      };
      group.counts.set(item.amount, (group.counts.get(item.amount) ?? 0) + 1);
      amountGroups.set(key, group);
    }
  }
  // 样本为该商家最近的记录（最多 20 笔），阈值 = max(min(2, 样本数), ceil(样本数 / 2))：
  // 只有 1 笔记录时阈值为 1，≥ 2 笔时为 max(2, ceil(样本数 / 2))。
  const automaticCategoryThreshold = Math.max(
    Math.min(automaticCategoryMinimumRecordCount, records.length),
    Math.ceil(records.length * automaticCategoryRecordRatio),
  );
  return {
    recommendedAccountIds: [...accountCounts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, recommendedAccountLimit)
      .map(([id]) => id),
    automaticCategoryIds: [...categoryCounts]
      .filter(([, count]) => count >= automaticCategoryThreshold)
      .sort((a, b) => b[1] - a[1])
      .flatMap(([id]) =>
        Array.from(
          { length: usualItemCount(categoryItemCounts.get(id)) },
          () => id,
        ),
      ),
    quickAmounts: [...amountGroups.values()].map(
      ({ categoryId, currency, counts }) => {
        const [lastAmount] = counts.keys();
        return {
          categoryId,
          currency,
          lastAmount,
          frequentAmounts: [...counts]
            .filter(
              ([amount, count]) =>
                count >= frequentAmountMinimumOccurrenceCount &&
                amount !== lastAmount,
            )
            .sort((a, b) => b[1] - a[1])
            .slice(0, frequentAmountLimit)
            .map(([amount]) => amount),
        };
      },
    ),
  };
}

/** 同一小分类一笔里最常记几条（如去程、回程各一条）；同样多时取最近记录的条数。 */
function usualItemCount(counts: Map<number, number> | undefined): number {
  let usual = 1;
  let usualRecords = 0;
  for (const [itemCount, records] of counts ?? []) {
    if (records > usualRecords) {
      usual = itemCount;
      usualRecords = records;
    }
  }
  return usual;
}
