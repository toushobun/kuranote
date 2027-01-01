import { serverFallbackTimeZone } from "config/dateTime";
import { translate } from "i18n/translate";
import type { CategoryTreeItem } from "types/categories";
import type { StatisticsRankItem } from "types/statistics";
import type {
  MerchantSpendingTotal,
  SpendingRankingEntry,
  SpendingSummary,
} from "types/transactions";
import { formatAmount } from "utils/accounts";
import { getDateKeyInTimeZone } from "utils/transactions";

export type SpendingFlow = "expense" | "income";

/** 首卡下方的一格小指标。 */
export type SpendingMetric = { label: string; value: string };

/** 只有收入的对象（如发工资的公司、工资分类）按收入显示，其余按支出。 */
export function getSpendingFlow(
  total: Pick<MerchantSpendingTotal, "expense" | "income">,
): SpendingFlow {
  return Number(total.expense) === 0 && Number(total.income) > 0
    ? "income"
    : "expense";
}

/** 月均 = 累计 ÷ 从第一笔所在月到本月的月数；没有记录时为 null。 */
export function getSpendingMonthlyAverage(
  summary: Pick<SpendingSummary, "expense" | "income" | "monthSpan">,
  flow: SpendingFlow,
) {
  if (summary.monthSpan <= 0) return null;
  return Math.round(Number(summary[flow]) / summary.monthSpan);
}

/** 最近一次的日期：今年只写月 / 日，往年带上年份。 */
export function formatSpendingLatestDate(isoString: string, now = new Date()) {
  const [year, month, day] = getDateKeyInTimeZone(
    isoString,
    serverFallbackTimeZone,
  )
    .split("-")
    .map(Number);
  const currentYear = Number(currentMonthKey(now).slice(0, 4));
  return year === currentYear ? `${month}/${day}` : `${year}/${month}/${day}`;
}

/** 默认加深的月份：所选年份里最后一个有记录的月；都没有时为 -1。 */
export function getLatestActiveMonthIndex(months: SpendingSummary["months"]) {
  return months.findLastIndex((month) => month.transactionCount > 0);
}

/** 商家、分类详情首卡下方三格：笔数 / 月均 / 最近一次。 */
export function getSpendingMetrics(
  summary: SpendingSummary,
  flow: SpendingFlow,
): SpendingMetric[] {
  const monthlyAverage = getSpendingMonthlyAverage(summary, flow);
  return [
    {
      label: translate("spendingDetail.countLabel"),
      value: translate("spendingDetail.countValue", {
        count: String(summary.transactionCount),
      }),
    },
    {
      label: translate("spendingDetail.monthlyAverageLabel"),
      value:
        monthlyAverage === null
          ? "—"
          : formatAmount(monthlyAverage, summary.currency),
    },
    {
      label: translate("spendingDetail.latestLabel"),
      value: summary.latestTransactionAt
        ? formatSpendingLatestDate(summary.latestTransactionAt)
        : "—",
    },
  ];
}

/** 账户详情首卡下方三格（#1528）：本月支出 / 本月收入 / 笔数。 */
export function getAccountSpendingMetrics(
  summary: SpendingSummary,
  now = new Date(),
): SpendingMetric[] {
  const monthKey = currentMonthKey(now);
  const month = summary.months.find((item) => item.key === monthKey);
  return [
    ...(["expense", "income"] as const).map((flow) => ({
      label: translate(`spendingDetail.currentMonthLabels.${flow}`),
      value: formatAmount(month?.[flow] ?? "0", summary.currency),
    })),
    {
      label: translate("spendingDetail.countLabel"),
      value: translate("spendingDetail.countValue", {
        count: String(summary.transactionCount),
      }),
    },
  ];
}

/** 排行一项的图标与所属大分类（分类用图标 key，商家用头像）。 */
export type SpendingRankItemDetail = Pick<
  StatisticsRankItem,
  "iconName" | "iconUrl" | "parentName"
>;

/** 排行（#1528）：只留这个方向有金额的，金额大的在前。 */
export function buildSpendingRankItems(
  entries: readonly SpendingRankingEntry[],
  flow: SpendingFlow,
  details: ReadonlyMap<string, SpendingRankItemDetail> = new Map(),
): StatisticsRankItem[] {
  return entries
    .filter((entry) => Number(entry[flow]) > 0)
    .sort((a, b) => Number(b[flow]) - Number(a[flow]))
    .map((entry) => ({
      ...details.get(entry.id),
      amount: entry[flow],
      id: entry.id,
      name: entry.name,
      transactionCount: entry.transactionCount,
    }));
}

/**
 * 小分类排行的图标；withParentName 时名称前带所属大分类（账户详情页），
 * 大分类详情页里都是同一个大分类，不带。
 */
export function buildCategoryRankDetails(
  categories: readonly CategoryTreeItem[],
  withParentName: boolean,
): Map<string, SpendingRankItemDetail> {
  return new Map(
    categories.flatMap((parent) =>
      parent.children.map((child) => [
        child.id,
        {
          iconName: child.icon_name,
          ...(withParentName ? { parentName: parent.name } : {}),
        },
      ]),
    ),
  );
}

function currentMonthKey(now: Date) {
  return getDateKeyInTimeZone(now.toISOString(), serverFallbackTimeZone).slice(
    0,
    7,
  );
}
