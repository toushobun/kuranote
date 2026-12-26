import {
  loadActivityLogDayCounts,
  loadActivityLogPage,
  undoLedgerActivity,
} from "internal/activityLog/adapter/next/actions";
import { loadActivityLog } from "internal/activityLog/adapter/next/loadActivityLog";
import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { ActivityLogTemplate } from "templates/settings/ActivityLog/ActivityLog";

export default async function SettingsActivityRoute() {
  const noLedgerPage = await loadNoLedgerPage("activity");
  if (noLedgerPage) return noLedgerPage;

  const { canUndo, dayCounts, dayPage } = await loadActivityLog();
  return (
    <ActivityLogTemplate
      canUndo={canUndo}
      initialDayCounts={dayCounts}
      initialDayPage={dayPage}
      loadDayCountsAction={loadActivityLogDayCounts}
      loadPageAction={loadActivityLogPage}
      undoAction={undoLedgerActivity}
    />
  );
}
