import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { exportCurrentLedgerData } from "internal/dataExport/adapter/next/actions";
import { DataExportTemplate } from "templates/settings/DataExport/DataExport";

export default async function SettingsDataExportRoute() {
  const noLedgerPage = await loadNoLedgerPage("dataExport");
  if (noLedgerPage) return noLedgerPage;

  return <DataExportTemplate exportAction={exportCurrentLedgerData} />;
}
