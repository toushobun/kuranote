import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { loadStatisticsView } from "internal/statistics/adapter/next/loadStatisticsViews";
import { StatisticsTemplate } from "templates/statistics/Statistics";

export default async function StatisticsRoute({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const noLedgerPage = await loadNoLedgerPage("statistics");
  if (noLedgerPage) return noLedgerPage;

  const params = await searchParams;
  const view = await loadStatisticsView(params.month);

  return <StatisticsTemplate {...view} />;
}
