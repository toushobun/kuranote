import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { loadStatisticsView } from "internal/statistics/adapter/next/loadStatisticsViews";
import { StatisticsTemplate } from "templates/statistics/Statistics";

export default async function StatisticsRoute({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const [noLedgerPage, params] = await Promise.all([
    loadNoLedgerPage("statistics"),
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const view = await loadStatisticsView(params.month);

  return <StatisticsTemplate {...view} />;
}
