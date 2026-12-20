import {
  loadImportJob,
  loadImportJobFailedRows,
  loadImportJobUndoSummary,
  retryImportJob,
  stopImportJob,
  undoImportJob,
} from "internal/dataImport/adapter/next/actions";
import { loadImportJobPage } from "internal/dataImport/adapter/next/loadImportJobs";
import { ImportJobProgressTemplate } from "templates/settings/ImportJobProgress/ImportJobProgress";

/** 「撤回这次导入」在服务端分批删除，给足执行时间。 */
export const maxDuration = 300;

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
      loadUndoSummaryAction={loadImportJobUndoSummary}
      retryJobAction={retryImportJob}
      stopJobAction={stopImportJob}
      undoJobAction={undoImportJob}
    />
  );
}
