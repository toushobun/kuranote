import type { StatisticsRankItem } from "types/statistics";
import { getIntlLocale } from "i18n/translate";

/** 环形图最多单独显示的分类数，其余合并为「其他」。 */
export const statisticsShareSliceLimit = 5;

/** 每日趋势纵轴刻度的格数（0 以上画几条网格线）。 */
const dailyChartTickCount = 3;

export type StatisticsShareSlice = {
  amount: number;
  id: string;
  isOther: boolean;
  name: string;
  percent: number;
};

/** 与上个月相比的增减百分比（四舍五入）；上个月没有金额时无法比较，返回 null。 */
export function calculateMonthOverMonthPercent(
  current: string,
  previous: string,
): number | null {
  const currentValue = Number(current);
  const previousValue = Number(previous);

  if (
    !Number.isFinite(currentValue) ||
    !Number.isFinite(previousValue) ||
    previousValue <= 0
  ) {
    return null;
  }

  return Math.round(((currentValue - previousValue) / previousValue) * 100);
}

/** 日均金额；还没有经过的天数（未来的月份）返回 null。 */
export function calculateDailyAverage(
  total: string,
  elapsedDayCount: number,
): number | null {
  const value = Number(total);

  if (!Number.isFinite(value) || elapsedDayCount <= 0) return null;

  return value / elapsedDayCount;
}

/** 金额占合计的百分比（四舍五入，0～100）。 */
export function calculateSharePercent(amount: number, total: number) {
  if (!Number.isFinite(amount) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round((amount / total) * 100)));
}

/**
 * 每日趋势纵轴：最大值向上取到「1 / 2 / 5 × 10 的幂」的整齐刻度，
 * 共 dailyChartTickCount 格。没有金额时返回空刻度。
 */
export function buildDailyChartAxis(amounts: readonly number[]) {
  const maxAmount = Math.max(0, ...amounts.filter(Number.isFinite));

  if (maxAmount <= 0) return { max: 0, ticks: [] as number[] };

  const rawStep = maxAmount / dailyChartTickCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step =
    [1, 2, 5, 10]
      .map((factor) => factor * magnitude)
      .find((candidate) => candidate >= rawStep) ?? 10 * magnitude;
  const ticks = Array.from(
    { length: dailyChartTickCount + 1 },
    (_, index) => index * step,
  );

  return { max: step * dailyChartTickCount, ticks };
}

/** 金额最大的一天的下标；没有金额时返回 -1。 */
export function findPeakDayIndex(amounts: readonly number[]) {
  let peakIndex = -1;

  amounts.forEach((amount, index) => {
    if (amount > 0 && (peakIndex < 0 || amount > amounts[peakIndex])) {
      peakIndex = index;
    }
  });

  return peakIndex;
}

/** 环形图的扇区：前 statisticsShareSliceLimit 个分类单独显示，其余合并为「其他」。 */
export function buildShareSlices(
  ranking: readonly StatisticsRankItem[],
  otherLabel: string,
): StatisticsShareSlice[] {
  const amounts = ranking.map((item) => Number(item.amount));
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  // 只多出 1 个时直接显示它本身，不必合并成「其他」。
  const visibleCount =
    ranking.length > statisticsShareSliceLimit + 1
      ? statisticsShareSliceLimit
      : ranking.length;
  const slices = ranking.slice(0, visibleCount).map((item, index) => ({
    amount: amounts[index],
    id: item.id,
    isOther: false,
    name: item.name,
    percent: calculateSharePercent(amounts[index], total),
  }));
  const otherAmount = amounts
    .slice(visibleCount)
    .reduce((sum, amount) => sum + amount, 0);

  if (otherAmount > 0) {
    slices.push({
      amount: otherAmount,
      id: "other",
      isOther: true,
      name: otherLabel,
      percent: calculateSharePercent(otherAmount, total),
    });
  }

  return slices;
}

/** 纵轴刻度的简短写法，例如 10000 → 1万（英语 10K）。 */
export function formatCompactAxisAmount(value: number) {
  return new Intl.NumberFormat(getIntlLocale(), {
    maximumFractionDigits: 1,
    notation: "compact",
  }).format(value);
}
