import {
  loadImportJob,
  loadImportJobFailedRows,
  retryImportJob,
  stopImportJob,
} from "internal/dataImport/adapter/next/actions";
import { loadImportJobPage } from "internal/dataImport/adapter/next/loadImportJobs";
import { ImportJobProgressTemplate } from "templates/settings/ImportJobProgress/ImportJobProgress";

export default async function ImportJobRoute({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  const { job, ledgerId } = await loadImportJobPage(jobId);

  return (
    <ImportJobProgressTemplate
      initialJob={job}
      ledgerId={ledgerId}
      loadFailedRowsAction={loadImportJobFailedRows}
      loadJobAction={loadImportJob}
      retryJobAction={retryImportJob}
      stopJobAction={stopImportJob}
    />
  );
}
