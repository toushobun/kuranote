// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createImportJobService: vi.fn(),
  createRequestContainer: vi.fn(),
  createServerRequestDependencies: vi.fn(),
  requireCurrentUserAndLedger: vi.fn(),
  revalidatePath: vi.fn(),
  service: {
    createJob: vi.fn(),
    getFailedRows: vi.fn(),
    getJobView: vi.fn(),
    retryFailed: vi.fn(),
    startJob: vi.fn(),
    stopJob: vi.fn(),
  },
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  requireCurrentUserAndLedger: mocks.requireCurrentUserAndLedger,
}));
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createServerRequestDependencies,
}));
vi.mock("internal/container", () => ({
  createRequestContainer: mocks.createRequestContainer,
}));

import {
  createImportJob,
  loadImportJob,
  loadImportJobFailedRows,
  retryImportJob,
  startImportJob,
  stopImportJob,
} from "internal/dataImport/adapter/next/actions";
import { importJobMessages } from "internal/dataImport/errors";
import {
  ConflictError,
  ValidationError,
} from "internal/shared/errors/appError";
import { makeImportJobView } from "test/mocks/importJob";

const jobId = makeImportJobView().id;
const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const currentLedger = {
  baseCurrency: "JPY",
  currentUserRole: "owner" as const,
  id: ledgerId,
  name: "家庭账本",
};

const errorState = (error: string) => ({
  error,
  errorKey: expect.any(String),
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  mocks.requireCurrentUserAndLedger.mockResolvedValue({
    currentLedger,
    userId,
  });
  mocks.createServerRequestDependencies.mockResolvedValue({});
  mocks.createRequestContainer.mockReturnValue({
    dataImport: { createImportJobService: mocks.createImportJobService },
  });
  mocks.createImportJobService.mockReturnValue(mocks.service);
});

describe("createImportJob", () => {
  it("用当前账本与用户建任务，返回上传目录", async () => {
    mocks.service.createJob.mockResolvedValue({
      folder: `${userId}/${jobId}`,
      jobId,
    });

    const state = await createImportJob({
      fileName: " 随手记.xlsx ",
      photoChunkCount: 2,
      source: "suishouji",
    });

    expect(state).toEqual({ folder: `${userId}/${jobId}`, jobId });
    expect(mocks.createImportJobService).toHaveBeenCalledWith(
      currentLedger,
      userId,
    );
    expect(mocks.service.createJob).toHaveBeenCalledWith({
      fileName: "随手记.xlsx",
      photoChunkCount: 2,
      source: "suishouji",
    });
  });

  it.each([
    ["文件名为空", { fileName: " ", photoChunkCount: 0, source: "excel" }],
    ["来源未知", { fileName: "a.xlsx", photoChunkCount: 0, source: "other" }],
    [
      "照片块数超过上限",
      { fileName: "a.xlsx", photoChunkCount: 101, source: "excel" },
    ],
  ])("%s时不建任务", async (_name, input) => {
    const state = await createImportJob(
      input as Parameters<typeof createImportJob>[0],
    );

    expect(state).toEqual(errorState(importJobMessages.startFailed));
    expect(mocks.service.createJob).not.toHaveBeenCalled();
  });
});

describe("startImportJob", () => {
  it("开始后失效数据导入导出页，让入口页显示进度卡片", async () => {
    mocks.service.startJob.mockResolvedValue(undefined);

    expect(await startImportJob(jobId)).toEqual({});
    expect(mocks.service.startJob).toHaveBeenCalledWith(jobId);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/settings/data");
  });

  it("同一账本已有导入在进行时返回 Service 的文案", async () => {
    mocks.service.startJob.mockRejectedValue(
      new ConflictError("import_job_running", importJobMessages.alreadyRunning),
    );

    expect(await startImportJob(jobId)).toEqual(
      errorState(importJobMessages.alreadyRunning),
    );
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("未知异常只返回统一兜底提示", async () => {
    mocks.service.startJob.mockRejectedValue(new Error("database secret"));

    expect(await startImportJob(jobId)).toEqual(
      errorState(importJobMessages.startFailed),
    );
  });

  it("依赖构造瞬时异常时返回兜底提示，而不是抛给客户端", async () => {
    mocks.createServerRequestDependencies.mockRejectedValue(
      new Error("connection reset"),
    );

    expect(await startImportJob(jobId)).toEqual(
      errorState(importJobMessages.startFailed),
    );
  });

  it("任务 ID 不是 UUID 时不调用 Service", async () => {
    expect(await startImportJob("job-1")).toEqual(
      errorState(importJobMessages.notFound),
    );
    expect(mocks.service.startJob).not.toHaveBeenCalled();
  });

  it("先校验登录状态与账本成员身份", async () => {
    mocks.requireCurrentUserAndLedger.mockRejectedValueOnce(
      new Error("NEXT_REDIRECT:/login"),
    );

    await expect(startImportJob(jobId)).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(mocks.service.startJob).not.toHaveBeenCalled();
  });
});

describe("stopImportJob", () => {
  it("停止后失效数据导入导出页", async () => {
    mocks.service.stopJob.mockResolvedValue(undefined);

    expect(await stopImportJob(jobId)).toEqual({});
    expect(mocks.service.stopJob).toHaveBeenCalledWith(jobId);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/settings/data");
  });

  it("应用错误安全返回", async () => {
    mocks.service.stopJob.mockRejectedValue(
      new ValidationError("import_job_not_found", importJobMessages.notFound),
    );

    expect(await stopImportJob(jobId)).toEqual(
      errorState(importJobMessages.notFound),
    );
  });
});

describe("retryImportJob", () => {
  it("改回待执行后失效数据导入导出页", async () => {
    mocks.service.retryFailed.mockResolvedValue(undefined);

    expect(await retryImportJob(jobId)).toEqual({});
    expect(mocks.service.retryFailed).toHaveBeenCalledWith(jobId);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/settings/data");
  });

  it("账本上已有导入在进行时返回提示，不失效页面", async () => {
    mocks.service.retryFailed.mockRejectedValue(
      new ConflictError("import_job_running", importJobMessages.alreadyRunning),
    );

    expect(await retryImportJob(jobId)).toEqual(
      errorState(importJobMessages.alreadyRunning),
    );
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("任务 ID 不正确时不调用服务", async () => {
    expect(await retryImportJob("x")).toEqual(
      errorState(importJobMessages.notFound),
    );
    expect(mocks.service.retryFailed).not.toHaveBeenCalled();
  });
});

describe("loadImportJobFailedRows", () => {
  it("返回文件名与失败的行", async () => {
    const result = { fileName: "随手记.xlsx", rows: [] };
    mocks.service.getFailedRows.mockResolvedValue(result);

    expect(await loadImportJobFailedRows(jobId)).toEqual(result);
  });

  it("读取失败时返回兜底提示", async () => {
    mocks.service.getFailedRows.mockRejectedValue(new Error("timeout"));

    expect(await loadImportJobFailedRows(jobId)).toEqual(
      errorState(importJobMessages.failedRowsFailed),
    );
  });
});

describe("loadImportJob", () => {
  it("导入中只返回进度，不失效页面", async () => {
    const job = makeImportJobView({ createdPlaceholderCount: 1 });
    mocks.service.getJobView.mockResolvedValue(job);

    expect(await loadImportJob(jobId)).toEqual({ job });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("结束且新建了待邀请成员时失效成员相关页面", async () => {
    mocks.service.getJobView.mockResolvedValue(
      makeImportJobView({ createdPlaceholderCount: 1, status: "completed" }),
    );

    await loadImportJob(jobId);

    expect(mocks.revalidatePath.mock.calls.map(([path]) => path)).toEqual([
      `/ledgers/${ledgerId}/settings`,
      "/accounts",
      "/settings/data/import",
    ]);
  });

  it("读取失败时返回兜底提示", async () => {
    mocks.service.getJobView.mockRejectedValue(new Error("timeout"));

    expect(await loadImportJob(jobId)).toEqual(
      errorState(importJobMessages.loadFailed),
    );
  });
});
