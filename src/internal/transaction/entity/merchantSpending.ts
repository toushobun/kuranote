/** 商家消费汇总里某个月的收支（#1502）。 */
export type MerchantSpendingMonth = {
  expense: string;
  income: string;
  /** `YYYY-MM`。 */
  key: string;
  transactionCount: number;
};

/** 商家消费详情页（#1502）：累计、每月金额与年份。 */
export type MerchantSpendingSummary = {
  currency: string;
  expense: string;
  /** 第一笔记录所在的月份（`YYYY-MM`），没有记录时为 null。 */
  firstMonthKey: string | null;
  income: string;
  latestTransactionAt: string | null;
  missingRateCount: number;
  /** 从第一笔所在月到本月的月数（算月均用），没有记录时为 0。 */
  monthSpan: number;
  /** 所选年份 1～12 月，没有记录的月份金额为 0。 */
  months: MerchantSpendingMonth[];
  transactionCount: number;
  year: number;
  /** 有记录的年份，从新到旧。 */
  years: number[];
};

/** 明细筛选 / 搜索里出现的商家合计（#1502）。 */
export type MerchantSpendingTotal = {
  currency: string;
  expense: string;
  income: string;
  merchantId: string;
  transactionCount: number;
};

/** 搜索词命中商家名称 / 别名时显示的商家（#1502）。 */
export type TransactionSearchMerchantHit = {
  iconUrl: string | null;
  id: string;
  name: string;
  total: MerchantSpendingTotal;
};
