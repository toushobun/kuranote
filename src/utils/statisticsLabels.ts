import { translate } from "i18n/translate";

/** 「比上月 ↓8%」；与上个月相同时为「比上月 持平」。 */
export function formatMonthOverMonthLabel(percent: number) {
  if (percent === 0) return translate("statistics.labels.monthOverMonthFlat");

  return translate("statistics.labels.monthOverMonth", {
    direction: percent < 0 ? "down" : "up",
    percent: String(Math.abs(percent)),
  });
}

export function formatTransactionCountLabel(count: number) {
  return translate("statistics.labels.transactionCount", {
    count: String(count),
  });
}

/** 每日趋势图给读屏的说明，例如「每日支出趋势，最多的是 9 日 ¥26,800」。 */
export function formatDailyTrendAriaLabel(
  title: string,
  peak: { amount: string; day: number } | null,
) {
  return peak
    ? translate("statistics.labels.dailyTrendAria", {
        amount: peak.amount,
        day: String(peak.day),
        title,
      })
    : title;
}
