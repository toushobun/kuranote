import { serverFallbackTimeZone } from "config/dateTime";
import type {
  MerchantSpendingSummary,
  MerchantSpendingTotal,
} from "types/transactions";
import { getDateKeyInTimeZone } from "utils/transactions";

export type MerchantSpendingFlow = "expense" | "income";

/** 只有收入的商家（如公司发工资）按收入显示，其余按支出。 */
export function getMerchantSpendingFlow(
  total: Pick<MerchantSpendingTotal, "expense" | "income">,
): MerchantSpendingFlow {
  return Number(total.expense) === 0 && Number(total.income) > 0
    ? "income"
    : "expense";
}

/** 月均 = 累计 ÷ 从第一笔所在月到本月的月数；没有记录时为 null。 */
export function getMerchantMonthlyAverage(
  summary: Pick<MerchantSpendingSummary, "expense" | "income" | "monthSpan">,
  flow: MerchantSpendingFlow,
) {
  if (summary.monthSpan <= 0) return null;
  return Math.round(Number(summary[flow]) / summary.monthSpan);
}

/** 最近一次的日期：今年只写月 / 日，往年带上年份。 */
export function formatMerchantLatestDate(isoString: string, now = new Date()) {
  const [year, month, day] = getDateKeyInTimeZone(
    isoString,
    serverFallbackTimeZone,
  )
    .split("-")
    .map(Number);
  const currentYear = Number(
    getDateKeyInTimeZone(now.toISOString(), serverFallbackTimeZone).slice(0, 4),
  );
  return year === currentYear ? `${month}/${day}` : `${year}/${month}/${day}`;
}

/** 默认加深的月份：所选年份里最后一个有记录的月；都没有时为 -1。 */
export function getLatestActiveMonthIndex(
  months: MerchantSpendingSummary["months"],
) {
  return months.findLastIndex((month) => month.transactionCount > 0);
}
