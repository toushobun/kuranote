/** 消费详情页的对象（#1502 商家、#1528 分类 / 账户）。 */
export const spendingSubjectKinds = [
  "merchant",
  "parentCategory",
  "category",
  "account",
] as const;

export type SpendingSubjectKind = (typeof spendingSubjectKinds)[number];

export type SpendingSubject = { id: string; kind: SpendingSubjectKind };

/** 消费汇总里某个月的收支。 */
export type SpendingMonth = {
  expense: string;
  income: string;
  /** `YYYY-MM`。 */
  key: string;
  transactionCount: number;
};

/** 消费详情页：累计、每月金额与年份。 */
export type SpendingSummary = {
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
  months: SpendingMonth[];
  transactionCount: number;
  year: number;
  /** 有记录的年份，从新到旧。 */
  years: number[];
};

/** 消费详情页排行（#1528）里的一项：一个小分类或一家商家的累计收支。 */
export type SpendingRankingEntry = {
  expense: string;
  id: string;
  income: string;
  name: string;
  transactionCount: number;
};

/** 消费详情页排行（#1528）：累计按小分类、按商家的收支。 */
export type SpendingRanking = {
  categories: SpendingRankingEntry[];
  currency: string;
  merchants: SpendingRankingEntry[];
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
