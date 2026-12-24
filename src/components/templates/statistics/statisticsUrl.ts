import { routePaths, routeWithQuery } from "config/paths";
import type { StatisticsRankingKind } from "config/statisticsMessages";
import { getMonthDateRange } from "templates/transactions/transactionFilterDates";
import { transactionsListHref } from "templates/transactions/transactionListUrl";
import type { StatisticsFlowType } from "types/statistics";

/** 统计页当前看的月份、收支方向与排行页签（#1337），写进网址供明细页返回。 */
export type StatisticsViewSettings = {
  flow: StatisticsFlowType;
  month: string;
  ranking: StatisticsRankingKind;
};

type StatisticsSearchParams = Record<string, string | string[] | undefined>;

const defaultFlow: StatisticsFlowType = "expense";
const defaultRanking: StatisticsRankingKind = "category";
const flowValues = new Set<string>(["expense", "income"]);
const rankingValues = new Set<string>(["category", "merchant"]);

export function statisticsViewHref({
  flow,
  month,
  ranking,
}: StatisticsViewSettings) {
  return routeWithQuery(routePaths.statistics, {
    flow: flow === defaultFlow ? undefined : flow,
    month,
    ranking: ranking === defaultRanking ? undefined : ranking,
  });
}

/** 网址里的收支方向与排行页签；不合法时用默认值。 */
export function parseStatisticsViewParams(
  searchParams: StatisticsSearchParams,
): Pick<StatisticsViewSettings, "flow" | "ranking"> {
  const read = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const flow = read("flow");
  const ranking = read("ranking");
  return {
    flow:
      flow && flowValues.has(flow) ? (flow as StatisticsFlowType) : defaultFlow,
    ranking:
      ranking && rankingValues.has(ranking)
        ? (ranking as StatisticsRankingKind)
        : defaultRanking,
  };
}

/**
 * 排行的一项点进明细（#1337）：按收支方向、统计月份与该分类（小分类）或商家筛选，
 * 明细页带上返回统计页的网址。
 */
export function rankingTransactionsHref(
  view: StatisticsViewSettings,
  kind: StatisticsRankingKind,
  itemId: string,
) {
  return transactionsListHref({
    filters: {
      ...getMonthDateRange(view.month),
      ...(kind === "category"
        ? { categoryId: itemId }
        : { merchantId: itemId }),
      recordType: view.flow,
    },
    groupBy: "month",
    returnTo: statisticsViewHref({ ...view, ranking: kind }),
  });
}
