import type { MerchantRepeatRecord } from "internal/transaction/entity/merchantRepeatRecord";
import type {
  MerchantRepeatPattern,
  MerchantRepeatPeriod,
} from "internal/transaction/schema";

export const merchantRepeatPeriodMonths: Record<MerchantRepeatPeriod, number> =
  { "1m": 1, "3m": 3, "1y": 12 };

/** 订单种类：明细的分类 + 备注组合（不看顺序、金额与付款账户）。 */
function patternKey(record: MerchantRepeatRecord) {
  return record.items
    .map((item) => `${item.categoryId}:${item.note ?? ""}`)
    .sort()
    .join("|");
}

/**
 * 把记录（新的在前）按订单种类汇总：次数多的在前，次数相同时最近一次新的在前。
 * 每种订单的金额、明细与复制来源都取最近一笔。
 */
export function buildMerchantRepeatPatterns(
  records: readonly MerchantRepeatRecord[],
): MerchantRepeatPattern[] {
  const patterns = new Map<string, MerchantRepeatPattern>();
  for (const record of records) {
    const key = patternKey(record);
    const existing = patterns.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }
    patterns.set(key, {
      amount: record.amount,
      count: 1,
      currency: record.currency,
      items: record.items,
      key,
      latestRecordId: record.id,
      latestTransactionAt: record.transactionAt,
    });
  }
  // Map 保持插入顺序（最近一次新的在前），sort 是稳定排序。
  return [...patterns.values()].sort((a, b) => b.count - a.count);
}
