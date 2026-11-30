import { noLedgerMessages } from "config/noLedgerMessages";
import { loadNoLedgerPageState } from "internal/ledger/adapter/next/loadNoLedgerPageState";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
import { loadStatisticsView } from "internal/statistics/adapter/next/loadStatisticsViews";
import { StatisticsTemplate } from "templates/statistics/Statistics";

export default async function StatisticsRoute({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const noLedger = await loadNoLedgerPageState();

  if (noLedger) {
    return (
      <NoLedgerPageTemplate
        {...noLedgerMessages.pages.statistics}
        {...noLedger}
      />
    );
  }

  const params = await searchParams;
  const view = await loadStatisticsView(params.month);

  return <StatisticsTemplate {...view} />;
}
