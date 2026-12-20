import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ImportJobCleanupRepository } from "internal/dataImport/repository/importJobCleanupRepository";
import { runImportJobCleanup } from "internal/dataImport/service/importJobCleanupService";

function makeRepository(): ImportJobCleanupRepository {
  return {
    deleteExpiredJobs: vi.fn(async () => 3),
    removeOrphanFiles: vi.fn(async () => ({ failed: 1, removed: 7 })),
  };
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("runImportJobCleanup", () => {
  it("先删过期任务，再删任务已不存在的上传文件", async () => {
    const repository = makeRepository();

    expect(await runImportJobCleanup(repository)).toEqual({
      filesFailed: 1,
      filesRemoved: 7,
      jobsDeleted: 3,
    });
    expect(
      vi.mocked(repository.deleteExpiredJobs).mock.invocationCallOrder[0],
    ).toBeLessThan(
      vi.mocked(repository.removeOrphanFiles).mock.invocationCallOrder[0],
    );
  });

  it("删任务失败时照样删文件，只记安全日志", async () => {
    const repository = makeRepository();
    vi.mocked(repository.deleteExpiredJobs).mockRejectedValue(
      new Error("import_job_cleanup_jobs_failed"),
    );

    expect(await runImportJobCleanup(repository)).toEqual({
      filesFailed: 1,
      filesRemoved: 7,
      jobsDeleted: 0,
    });
    expect(console.error).toHaveBeenCalledWith(
      "[dataImport] expired import jobs cleanup failed",
      { errorName: "import_job_cleanup_jobs_failed" },
    );
  });

  it("删文件失败时保留已删的任务数", async () => {
    const repository = makeRepository();
    vi.mocked(repository.removeOrphanFiles).mockRejectedValue(new Error("x"));

    expect(await runImportJobCleanup(repository)).toEqual({
      filesFailed: 0,
      filesRemoved: 0,
      jobsDeleted: 3,
    });
  });
});
