import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { DataImportExportTemplate } from "templates/settings/DataImportExport";

export default async function SettingsDataRoute() {
  const noLedgerPage = await loadNoLedgerPage("data");
  if (noLedgerPage) return noLedgerPage;

  return <DataImportExportTemplate />;
}
