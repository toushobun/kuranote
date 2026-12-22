import type { StatisticsFlowType } from "types/statistics";

export type StatisticsRankingKind = "category" | "merchant";

export const statisticsPageMessages = {
  title: "统计",
  monthSwitcher: {
    next: "下个月",
    previous: "上个月",
  },
  flowTabsLabel: "收支类型",
  flowLabels: {
    expense: "支出",
    income: "收入",
  } satisfies Record<StatisticsFlowType, string>,
  monthTotalLabels: {
    expense: "本月支出",
    income: "本月收入",
  } satisfies Record<StatisticsFlowType, string>,
  balanceLabel: "结余",
  dailyAverageLabels: {
    expense: "日均支出",
    income: "日均收入",
  } satisfies Record<StatisticsFlowType, string>,
  mascotAlt: "数硬币的小猫",
  dailyTrendTitles: {
    expense: "每日支出趋势",
    income: "每日收入趋势",
  } satisfies Record<StatisticsFlowType, string>,
  shareTitle: "分类占比",
  shareCenterLabels: {
    expense: "总支出",
    income: "总收入",
  } satisfies Record<StatisticsFlowType, string>,
  shareOtherLabel: "其他",
  rankingTabsLabel: "排行类型",
  rankingTabs: {
    category: "分类",
    merchant: "商家",
  } satisfies Record<StatisticsRankingKind, string>,
  emptyRankingTitle: "暂无统计数据",
  emptyRankingDescriptions: {
    expense: "这个月还没有支出记录。",
    income: "这个月还没有收入记录。",
  } satisfies Record<StatisticsFlowType, string>,
} as const;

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
