import type { StatisticsFlowType } from "types/statistics";

export type StatisticsRankingKind = "category" | "merchant";

/** 「比上月 ↓8%」；与上个月相同时为「比上月 持平」。 */
export function formatMonthOverMonthLabel(percent: number) {
  if (percent === 0) return "比上月 持平";

  return `比上月 ${percent < 0 ? "↓" : "↑"}${Math.abs(percent)}%`;
}

export function formatTransactionCountLabel(count: number) {
  return `${count} 笔`;
}

/** 每日趋势图给读屏的说明，例如「每日支出趋势，最多的是 9 日 ¥26,800」。 */
export function formatDailyTrendAriaLabel(
  title: string,
  peak: { amount: string; day: number } | null,
) {
  return peak ? `${title}，最多的是 ${peak.day} 日 ${peak.amount}` : title;
}
