import { loadImportJobHistory } from "internal/dataImport/adapter/next/loadImportJobs";
import { ImportJobHistoryTemplate } from "templates/settings/ImportJobHistory/ImportJobHistory";

export default async function ImportJobHistoryRoute() {
  return <ImportJobHistoryTemplate jobs={await loadImportJobHistory()} />;
}
