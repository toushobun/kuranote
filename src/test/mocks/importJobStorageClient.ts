import { vi } from "vitest";

/**
 * 后台导入（#1242）开始时浏览器直接上传到 Storage：
 * `vi.mock("lib/supabase/client", () => import("test/mocks/importJobStorageClient"))`。
 */
export const importJobStorageUploadMock = vi.fn(
  async (): Promise<{ error: Error | null }> => ({ error: null }),
);

export function createClient() {
  return {
    storage: { from: () => ({ upload: importJobStorageUploadMock }) },
  };
}

/** 建任务、开始任务两个 Action 的默认成功实现。 */
export function createImportJobActionMocks(jobId = "job-1") {
  return {
    createJobAction: vi.fn(async () => ({
      folder: `user-1/${jobId}`,
      jobId,
    })),
    startJobAction: vi.fn(async () => ({})),
  };
}
