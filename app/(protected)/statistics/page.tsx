import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { loadStatisticsView } from "internal/statistics/adapter/next/loadStatisticsViews";
import { StatisticsCachedView } from "templates/statistics/StatisticsCachedPage";
import { parseStatisticsViewParams } from "templates/statistics/statisticsUrl";

export default async function StatisticsRoute({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [noLedgerPage, params] = await Promise.all([
    loadNoLedgerPage("statistics"),
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const month = typeof params.month === "string" ? params.month : undefined;
  const view = await loadStatisticsView(month);
  // 从明细页返回时恢复收支方向与排行页签（#1337）。
  const { flow, ranking } = parseStatisticsViewParams(params);

  return (
    <StatisticsCachedView
      data={{ ...view, initialFlowType: flow, initialRankingKind: ranking }}
      staticProps={{}}
    />
  );
}
