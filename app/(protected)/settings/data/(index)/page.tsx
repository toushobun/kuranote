import { noLedgerMessages } from "config/noLedgerMessages";
import { loadNoLedgerPageState } from "internal/ledger/adapter/next/loadNoLedgerPageState";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
import { DataImportExportTemplate } from "templates/settings/DataImportExport";

export default async function SettingsDataRoute() {
  const noLedger = await loadNoLedgerPageState();

  if (noLedger) {
    return (
      <NoLedgerPageTemplate
        {...noLedgerMessages.pages.data}
        {...noLedger}
      />
    );
  }

  return <DataImportExportTemplate />;
}
