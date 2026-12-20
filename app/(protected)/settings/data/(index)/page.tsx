import { loadRunningImportJob } from "internal/dataImport/adapter/next/loadImportJobs";
import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { DataImportExportTemplate } from "templates/settings/DataImportExport";

export default async function SettingsDataRoute() {
  const noLedgerPage = await loadNoLedgerPage("data");
  if (noLedgerPage) return noLedgerPage;

  return <DataImportExportTemplate runningJob={await loadRunningImportJob()} />;
}
