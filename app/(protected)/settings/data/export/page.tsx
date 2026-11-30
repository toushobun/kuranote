import { noLedgerMessages } from "config/noLedgerMessages";
import { loadNoLedgerPageState } from "internal/ledger/adapter/next/loadNoLedgerPageState";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
import { exportCurrentLedgerData } from "internal/dataExport/adapter/next/actions";
import { DataExportTemplate } from "templates/settings/DataExport/DataExport";

export default async function SettingsDataExportRoute() {
  const noLedger = await loadNoLedgerPageState();

  if (noLedger) {
    return (
      <NoLedgerPageTemplate
        {...noLedgerMessages.pages.dataExport}
        {...noLedger}
      />
    );
  }

  return <DataExportTemplate exportAction={exportCurrentLedgerData} />;
}
