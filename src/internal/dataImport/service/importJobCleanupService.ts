import type { ImportJobCleanupRepository } from "internal/dataImport/repository/importJobCleanupRepository";

export type ImportJobCleanupSummary = {
  filesFailed: number;
  filesRemoved: number;
  jobsDeleted: number;
};

/**
 * 先删过期任务，再删任务已不存在的上传文件（含刚删掉的任务的文件）。
 * 两步各自 try/catch：一步失败不影响另一步，没删掉的下次再删。
 */
export async function runImportJobCleanup(
  repository: ImportJobCleanupRepository,
): Promise<ImportJobCleanupSummary> {
  const summary: ImportJobCleanupSummary = {
    filesFailed: 0,
    filesRemoved: 0,
    jobsDeleted: 0,
  };
  try {
    summary.jobsDeleted = await repository.deleteExpiredJobs();
  } catch (error) {
    console.error("[dataImport] expired import jobs cleanup failed", {
      errorName: error instanceof Error ? error.message : "unknown",
    });
  }
  try {
    const result = await repository.removeOrphanFiles();
    summary.filesRemoved = result.removed;
    summary.filesFailed = result.failed;
  } catch (error) {
    console.error("[dataImport] import job files cleanup failed", {
      errorName: error instanceof Error ? error.message : "unknown",
    });
  }
  return summary;
}
