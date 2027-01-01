// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ImportExecutionUnit } from "internal/dataImport/entity/importRow";
import type { ImportUnitResult } from "internal/dataImport/entity/importExecution";
import {
  dataImportErrorCodes,
  dataImportErrorMessages,
  dataImportExecutionErrorMessages,
  importIncomeLinkErrorMessages,
  importJobMessages,
} from "internal/dataImport/errors";
import type {
  ImportJobRecord,
  ImportJobRepository,
  ImportJobUnitRecord,
  ImportJobUnitResult,
} from "internal/dataImport/repository/importJobRepository";
import {
  importBatchSize,
  importJobRunMaxDurationSeconds,
  importJobUndoBatchSize,
} from "internal/dataImport/schema";
import {
  createImportJobService,
  importJobLeaseMilliseconds,
  type ImportJobPhotoUploader,
} from "internal/dataImport/service/importJobService";
import type { ImportJobPayload } from "internal/dataImport/util/parseImportJobPayload";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import { makeIncomeExpenseUnit, makeTransferUnit } from "test/mocks/dataImport";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const jobId = "00000000-0000-4000-8000-000000000071";

function makeJob(overrides: Partial<ImportJobRecord> = {}): ImportJobRecord {
  return {
    createdAt: "2026-12-20T16:45:00.000Z",
    createdBy: userId,
    createdPlaceholderCount: 0,
    expenseItemIds: {},
    failureCount: 0,
    fileName: "随手记.xlsx",
    finishedAt: null,
    holderMapping: {},
    holderMissingCount: 0,
    id: jobId,
    leaseUntil: null,
    ledgerId,
    photoChunkCount: 0,
    photoDoneCount: 0,
    photoTotal: 0,
    source: "excel",
    status: "running",
    successCount: 0,
    timeZoneOffsetMinutes: -540,
    totalCount: 0,
    undoStartedAt: null,
    undoneAt: null,
    ...overrides,
  };
}

function encode(value: unknown) {
  return new TextEncoder().encode(JSON.stringify(value));
}

/** 记住任务与单元状态的内存仓库，行为与 Supabase 仓库一致。 */
function createFakeRepository(initialJob: ImportJobRecord | null) {
  let job = initialJob;
  let units: (ImportJobUnitRecord & { result?: ImportJobUnitResult })[] = [];
  const files = new Map<string, Uint8Array>();
  const repository: ImportJobRepository = {
    claimLease: vi.fn(async () => job?.status === "running"),
    deletePreparingJobs: vi.fn(async () => undefined),
    downloadFile: vi.fn(async (path: string) => {
      const file = files.get(path);
      if (!file) throw new Error("missing");
      return file;
    }),
    findJob: vi.fn(async () => (job ? { ...job } : null)),
    findRunningJob: vi.fn(async () =>
      job?.status === "running" ? { ...job } : null,
    ),
    finish: vi.fn(async (_id, status) => {
      if (job && (job.status === "running" || job.status === "preparing"))
        job = { ...job, finishedAt: "2026-12-20T17:00:00.000Z", status };
    }),
    insertJob: vi.fn(async () => jobId),
    insertUnits: vi.fn(
      async (_id, entries: Omit<ImportJobUnitRecord, "attempts" | "seq">[]) => {
        units = entries.map((entry, seq) => ({ ...entry, attempts: 0, seq }));
      },
    ),
    listFailedUnits: vi.fn(async () =>
      units
        .filter((unit) => unit.result?.status === "failed")
        .map((unit) => ({
          reason: unit.result!.reason ?? "",
          unit: unit.unit,
        })),
    ),
    listIssueUnits: vi.fn(async () =>
      units
        .filter(
          (unit) =>
            unit.result?.status === "failed" || unit.result?.warning != null,
        )
        .map((unit) => ({
          kind: unit.unit.kind,
          reason: unit.result?.reason ?? null,
          retryable: unit.result?.retryable ?? false,
          rowNumbers:
            unit.unit.kind === "incomeExpense"
              ? unit.unit.group.rowNumbers
              : [unit.unit.row.rowNumber],
          rowOrigins: unit.rowOrigins,
          status: unit.result!.status,
          warning: unit.result?.warning ?? null,
        })),
    ),
    listJobs: vi.fn(async () => (job ? [{ ...job }] : [])),
    getUndoSummary: vi.fn(async () => ({
      editedCount: 0,
      linkedCount: 0,
      photoCount: 0,
      recordCount: 0,
    })),
    undoBatch: vi.fn(async () => 0),
    listPendingUnits: vi.fn(async (_id, limit) =>
      units
        .filter((unit) => !unit.result || unit.result.status === "pending")
        .slice(0, limit)
        .map((unit) => ({
          ...unit,
          attempts: unit.result?.attempts ?? unit.attempts,
        })),
    ),
    markRunning: vi.fn(async (_id, input) => {
      job = { ...job!, ...input, status: "running" };
    }),
    resetFailedUnits: vi.fn(async () => {
      const failed = units.filter((unit) => unit.result?.status === "failed");
      units = units.map((unit) =>
        unit.result?.status === "failed"
          ? { ...unit, attempts: 0, result: undefined }
          : unit,
      );
      return failed.length;
    }),
    restartJob: vi.fn(async () => {
      job = { ...job!, failureCount: 0, finishedAt: null, status: "running" };
    }),
    saveUnitResults: vi.fn(async (_id, results) => {
      for (const result of results) {
        units[result.seq] = { ...units[result.seq], result };
      }
    }),
    updateProgress: vi.fn(async (current, patch) => {
      job = {
        ...job!,
        createdPlaceholderCount:
          current.createdPlaceholderCount +
          (patch.createdPlaceholderCountDelta ?? 0),
        expenseItemIds: patch.expenseItemIds ?? current.expenseItemIds,
        failureCount: current.failureCount + (patch.failureCountDelta ?? 0),
        holderMapping: patch.holderMapping ?? current.holderMapping,
        holderMissingCount:
          current.holderMissingCount + (patch.holderMissingCountDelta ?? 0),
        leaseUntil:
          patch.leaseUntil === undefined
            ? current.leaseUntil
            : patch.leaseUntil,
        photoDoneCount:
          current.photoDoneCount + (patch.photoDoneCountDelta ?? 0),
        successCount: current.successCount + (patch.successCountDelta ?? 0),
      };
    }),
  };
  return {
    files,
    get job() {
      return job;
    },
    repository,
    setJob(next: ImportJobRecord) {
      job = next;
    },
    get units() {
      return units;
    },
  };
}

function succeeded(recordId: string, warning: string | null = null) {
  return { recordId, status: "succeeded", warning } as const;
}

function failed(reason: string, retryable = false) {
  return { reason, retryable, status: "failed" } as const;
}

const executeBatch = vi.fn();
const wait = vi.fn(async () => undefined);
const uploadPhoto = vi.fn<ImportJobPhotoUploader>();
const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };

function setup(
  job: ImportJobRecord | null = makeJob(),
  specialStatusEnabled = false,
) {
  const fake = createFakeRepository(job);
  const service = createImportJobService({
    executionService: { executeBatch },
    importJobRepository: fake.repository,
    ledgerId,
    logger,
    specialStatusEnabled,
    uploadPhoto,
    userId,
    wait,
  });
  return { fake, service };
}

function entry(unit: ImportExecutionUnit, extra = {}) {
  return { photoFailed: false, photos: [], rowOrigins: null, unit, ...extra };
}

function payload(entries: ImportJobPayload["units"]): ImportJobPayload {
  return { holderMapping: {}, timeZoneOffsetMinutes: -540, units: entries };
}

const folder = `${userId}/${jobId}`;
const far = () => Date.now() + 60_000;

beforeEach(() => {
  vi.resetAllMocks();
  executeBatch.mockImplementation(
    async ({ units }: { units: ImportExecutionUnit[] }) => ({
      createdPlaceholderCount: 0,
      details: [],
      failureCount: 0,
      holderMissingCount: 0,
      resolvedHolderMapping: {},
      successCount: units.length,
      unitResults: units.map((_, index) => succeeded(`record-${index}`)),
    }),
  );
});

describe("createJob", () => {
  it("先丢弃本人在该账本上传到一半的任务，再建新任务", async () => {
    const { fake, service } = setup(null);

    expect(
      await service.createJob({
        fileName: "a.xlsx",
        photoChunkCount: 1,
        source: "suishouji",
      }),
    ).toEqual({ folder, jobId });
    expect(fake.repository.deletePreparingJobs).toHaveBeenCalledWith(
      ledgerId,
      userId,
    );
    expect(fake.repository.insertJob).toHaveBeenCalledWith({
      fileName: "a.xlsx",
      ledgerId,
      photoChunkCount: 1,
      source: "suishouji",
      userId,
    });
  });
});

describe("startJob", () => {
  it("读取上传的导入内容，写入单元并进入导入中", async () => {
    const { fake, service } = setup(makeJob({ status: "preparing" }));
    const units = [entry(makeTransferUnit()), entry(makeIncomeExpenseUnit())];
    fake.files.set(`${folder}/units.json`, encode(payload(units)));

    await service.startJob(jobId);

    expect(fake.repository.insertUnits).toHaveBeenCalledWith(jobId, units);
    expect(fake.repository.markRunning).toHaveBeenCalledWith(jobId, {
      holderMapping: {},
      photoTotal: 0,
      timeZoneOffsetMinutes: -540,
      totalCount: 2,
    });
  });

  it.each([
    ["文件读不到", null],
    ["内容不是导入格式", encode({ units: [] })],
    [
      "照片块号超过上传的块数",
      encode(
        payload([
          entry(makeIncomeExpenseUnit(), {
            photos: [
              {
                chunk: 0,
                full: [0, 10],
                height: 10,
                thumbnail: [10, 5],
                width: 10,
              },
            ],
          }),
        ]),
      ),
    ],
  ])("%s时不开始", async (_name, bytes) => {
    const { fake, service } = setup(makeJob({ status: "preparing" }));
    if (bytes) fake.files.set(`${folder}/units.json`, bytes);

    await expect(service.startJob(jobId)).rejects.toThrow(
      new ValidationError(
        dataImportErrorCodes.executionInvalid,
        dataImportErrorMessages[dataImportErrorCodes.executionInvalid],
      ),
    );
    expect(fake.repository.markRunning).not.toHaveBeenCalled();
  });

  it("账本没开退款报销功能时拒绝带待报销的内容", async () => {
    const { fake, service } = setup(makeJob({ status: "preparing" }));
    fake.files.set(
      `${folder}/units.json`,
      encode(
        payload([entry(makeIncomeExpenseUnit({ pendingReimbursement: true }))]),
      ),
    );

    await expect(service.startJob(jobId)).rejects.toThrow(
      importIncomeLinkErrorMessages.featureDisabled,
    );
    expect(fake.repository.insertUnits).not.toHaveBeenCalled();
  });

  it("已经开始的任务重复开始时什么都不做", async () => {
    const { fake, service } = setup(makeJob({ status: "running" }));

    await service.startJob(jobId);

    expect(fake.repository.downloadFile).not.toHaveBeenCalled();
  });

  it.each([
    ["不存在", null],
    ["属于其他账本", makeJob({ ledgerId: userId })],
  ])("任务%s时返回找不到", async (_name, job) => {
    const { service } = setup(job);

    await expect(service.startJob(jobId)).rejects.toThrow(
      new NotFoundError("import_job_not_found", importJobMessages.notFound),
    );
  });
});

async function startWith(entries: ImportJobPayload["units"], chunks = 0) {
  const context = setup(
    makeJob({ photoChunkCount: chunks, status: "preparing" }),
  );
  context.fake.files.set(`${folder}/units.json`, encode(payload(entries)));
  await context.service.startJob(jobId);
  return context;
}

describe("runJob", () => {
  it("按批执行到全部完成，逐批累计成功笔数并记下记录 ID", async () => {
    const entries = Array.from({ length: importBatchSize + 1 }, (_, index) =>
      entry(makeTransferUnit({ rowNumber: index + 2 })),
    );
    const { fake, service } = await startWith(entries);

    expect(await service.runJob({ deadline: far(), jobId })).toEqual({
      state: "finished",
    });
    expect(executeBatch).toHaveBeenCalledTimes(2);
    expect(executeBatch.mock.calls[0][0].units).toHaveLength(importBatchSize);
    expect(fake.job).toMatchObject({
      status: "completed",
      successCount: importBatchSize + 1,
    });
    expect(fake.units[0].result).toEqual({
      attempts: 0,
      reason: null,
      retryable: false,
      seq: 0,
      status: "succeeded",
      transactionRecordId: "record-0",
      warning: null,
    });
  });

  it("到截止时间还有剩余时放开租约，交给下一次请求", async () => {
    const entries = Array.from({ length: importBatchSize + 1 }, () =>
      entry(makeTransferUnit()),
    );
    const { fake, service } = await startWith(entries);
    let now = 1_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    executeBatch.mockImplementationOnce(async ({ units }) => {
      now = 3_000;
      return {
        createdPlaceholderCount: 0,
        details: [],
        failureCount: 0,
        holderMissingCount: 0,
        resolvedHolderMapping: {},
        successCount: units.length,
        unitResults: units.map(() => succeeded("r")),
      };
    });

    expect(await service.runJob({ deadline: 2_000, jobId })).toEqual({
      state: "remaining",
    });
    expect(fake.repository.updateProgress).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: jobId }),
      { leaseUntil: null },
    );
    vi.mocked(Date.now).mockRestore();
  });

  it("按最慢的一批估算来不及写完时不开始下一批", async () => {
    const entries = Array.from({ length: importBatchSize * 2 + 1 }, () =>
      entry(makeTransferUnit()),
    );
    const { service } = await startWith(entries);
    let now = 0;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    executeBatch.mockImplementation(async ({ units }) => {
      now += 1_000;
      return {
        createdPlaceholderCount: 0,
        details: [],
        failureCount: 0,
        holderMissingCount: 0,
        resolvedHolderMapping: {},
        successCount: units.length,
        unitResults: units.map(() => succeeded("r")),
      };
    });

    // 第一批用了 1 秒，剩 0.5 秒不够再写一批。
    expect(await service.runJob({ deadline: 1_500, jobId })).toEqual({
      state: "remaining",
    });
    expect(executeBatch).toHaveBeenCalledOnce();
    vi.mocked(Date.now).mockRestore();
  });

  it("租约比执行入口能活的最长时间还长，执行者还在时不会被接手", async () => {
    const { fake, service } = await startWith([entry(makeTransferUnit())]);
    await service.runJob({ deadline: far(), jobId });

    const [, now, until] = vi.mocked(fake.repository.claimLease).mock.calls[0];
    expect(until.getTime() - now.getTime()).toBe(importJobLeaseMilliseconds);
    expect(importJobLeaseMilliseconds).toBeGreaterThan(
      importJobRunMaxDurationSeconds * 1000,
    );
  });

  it("其他执行者持有租约时不执行", async () => {
    const { fake, service } = await startWith([entry(makeTransferUnit())]);
    vi.mocked(fake.repository.claimLease).mockResolvedValue(false);

    expect(await service.runJob({ deadline: far(), jobId })).toEqual({
      state: "idle",
    });
    expect(executeBatch).not.toHaveBeenCalled();
  });

  it("停止后不再执行下一批", async () => {
    const entries = Array.from({ length: importBatchSize + 1 }, () =>
      entry(makeTransferUnit()),
    );
    const { fake, service } = await startWith(entries);
    executeBatch.mockImplementationOnce(async ({ units }) => {
      await service.stopJob(jobId);
      return {
        createdPlaceholderCount: 0,
        details: [],
        failureCount: 0,
        holderMissingCount: 0,
        resolvedHolderMapping: {},
        successCount: units.length,
        unitResults: units.map(() => succeeded("r")),
      };
    });

    expect(await service.runJob({ deadline: far(), jobId })).toEqual({
      state: "idle",
    });
    expect(executeBatch).toHaveBeenCalledOnce();
    expect(fake.job).toMatchObject({
      leaseUntil: null,
      status: "stopped",
      successCount: importBatchSize,
    });
    // 停止前开始的那一批写完、放开租约后，进度页不再等待。
    expect((await service.getJobView(jobId)).executing).toBe(false);
  });

  it("租约还没过期时显示有执行者正在写入", async () => {
    const { service } = setup(
      makeJob({
        leaseUntil: new Date(Date.now() + 60_000).toISOString(),
        status: "stopped",
      }),
    );

    expect((await service.getJobView(jobId)).executing).toBe(true);
  });

  it("整批被拒时这一批全部记为失败，继续下一批", async () => {
    const entries = Array.from({ length: importBatchSize + 1 }, () =>
      entry(makeTransferUnit()),
    );
    const { fake, service } = await startWith(entries);
    executeBatch.mockRejectedValueOnce(
      new ValidationError("reference_invalid", "账户持有人不存在。"),
    );

    await service.runJob({ deadline: far(), jobId });

    expect(fake.job).toMatchObject({
      failureCount: importBatchSize,
      status: "completed",
      successCount: 1,
    });
    expect(fake.units[0].result?.reason).toBe("账户持有人不存在。");
  });

  it("未知异常只记安全日志，原因用统一文案", async () => {
    const { fake, service } = await startWith([entry(makeTransferUnit())]);
    executeBatch.mockRejectedValue(new Error("database secret"));

    await service.runJob({ deadline: far(), jobId });

    expect(fake.units[0].result?.reason).toBe(
      dataImportErrorMessages[dataImportErrorCodes.executionFailed],
    );
    expect(logger.error).toHaveBeenCalledWith(
      "[dataImport] import job batch failed unexpectedly",
      { errorName: "Error", jobId, ledgerId },
    );
  });

  it("上传照片后把照片 ID 交给执行服务；浏览器压缩失败的单元直接记为失败", async () => {
    const photo = {
      chunk: 0,
      full: [0, 3] as [number, number],
      height: 8,
      thumbnail: [3, 2] as [number, number],
      width: 6,
    };
    const { fake, service } = await startWith(
      [
        entry(makeIncomeExpenseUnit(), { photos: [photo] }),
        entry(makeIncomeExpenseUnit({ rowNumber: 3 }), { photoFailed: true }),
      ],
      1,
    );
    fake.files.set(`${folder}/photos-0.bin`, new Uint8Array([1, 2, 3, 4, 5]));
    uploadPhoto.mockResolvedValue("attachment-1");

    await service.runJob({ deadline: far(), jobId });

    expect(uploadPhoto).toHaveBeenCalledWith({
      full: new Uint8Array([1, 2, 3]),
      height: 8,
      ledgerId,
      thumbnail: new Uint8Array([4, 5]),
      width: 6,
    });
    const [sent] = executeBatch.mock.calls[0][0].units;
    expect(sent.group.attachmentIds).toEqual(["attachment-1"]);
    expect(executeBatch.mock.calls[0][0].units).toHaveLength(1);
    expect(fake.units[1].result?.reason).toBe(
      dataImportExecutionErrorMessages.photoUploadFailed,
    );
    expect(fake.job).toMatchObject({
      failureCount: 1,
      photoDoneCount: 1,
      successCount: 1,
    });
  });

  it("照片上传失败时这一笔留到下一批自动重试，其他照片照常", async () => {
    const photo = {
      chunk: 0,
      full: [0, 1] as [number, number],
      height: 8,
      thumbnail: [1, 1] as [number, number],
      width: 6,
    };
    const { fake, service } = await startWith(
      [
        entry(makeIncomeExpenseUnit(), { photos: [photo] }),
        entry(makeIncomeExpenseUnit({ rowNumber: 3 }), { photos: [photo] }),
      ],
      1,
    );
    fake.files.set(`${folder}/photos-0.bin`, new Uint8Array([1, 2]));
    uploadPhoto
      .mockResolvedValue("attachment-2")
      .mockRejectedValueOnce(new Error("storage"));

    await service.runJob({ deadline: far(), jobId });

    expect(executeBatch.mock.calls[0][0].units).toHaveLength(1);
    expect(fake.units[0].result).toMatchObject({
      attempts: 1,
      status: "succeeded",
    });
    expect(fake.units[1].result?.status).toBe("succeeded");
    expect(fake.job).toMatchObject({ failureCount: 0, successCount: 2 });
  });

  it("持有人映射与新建的待邀请成员、支出明细 ID 带到下一批", async () => {
    const entries = Array.from({ length: importBatchSize + 1 }, () =>
      entry(makeTransferUnit()),
    );
    const { fake, service } = await startWith(entries);
    const resolved = {
      小明: {
        kind: "placeholder",
        placeholderId: "00000000-0000-4000-8000-000000000051",
      },
    };
    executeBatch.mockImplementationOnce(async ({ units }) => ({
      createdExpenseItemIds: { 2: "item-2" },
      createdPlaceholderCount: 1,
      details: [],
      failureCount: 0,
      holderMissingCount: 0,
      resolvedHolderMapping: resolved,
      successCount: units.length,
      unitResults: units.map(
        (_: unknown, index: number): ImportUnitResult =>
          index === 0 ? succeeded("r", "未匹配持有人") : succeeded("r"),
      ),
    }));

    await service.runJob({ deadline: far(), jobId });

    expect(executeBatch.mock.calls[1][0]).toMatchObject({
      holderMapping: resolved,
      previousExpenseItemIds: { 2: "item-2" },
    });
    expect(fake.job).toMatchObject({
      createdPlaceholderCount: 1,
      holderMissingCount: 1,
    });
  });
});

describe("自动重试", () => {
  it("临时失败的单元等一会儿再试，最多重试 2 次后才记为失败", async () => {
    const { fake, service } = await startWith([entry(makeTransferUnit())]);
    executeBatch.mockImplementation(async () => ({
      createdPlaceholderCount: 0,
      details: [],
      failureCount: 1,
      holderMissingCount: 0,
      resolvedHolderMapping: {},
      successCount: 0,
      unitResults: [failed("网络不稳定。", true)],
    }));

    await service.runJob({ deadline: far(), jobId });

    expect(executeBatch).toHaveBeenCalledTimes(3);
    expect(wait).toHaveBeenCalledTimes(2);
    expect(fake.units[0].result).toMatchObject({
      attempts: 2,
      retryable: true,
      status: "failed",
    });
    expect(fake.job).toMatchObject({ failureCount: 1, status: "completed" });
  });

  it("重试成功时不计入失败", async () => {
    const { fake, service } = await startWith([entry(makeTransferUnit())]);
    executeBatch.mockResolvedValueOnce({
      createdPlaceholderCount: 0,
      details: [],
      failureCount: 1,
      holderMissingCount: 0,
      resolvedHolderMapping: {},
      successCount: 0,
      unitResults: [failed("网络不稳定。", true)],
    });

    await service.runJob({ deadline: far(), jobId });

    expect(fake.units[0].result).toMatchObject({
      attempts: 1,
      status: "succeeded",
    });
    expect(fake.job).toMatchObject({ failureCount: 0, successCount: 1 });
  });

  it("数据问题不重试，直接记为失败", async () => {
    const { fake, service } = await startWith([entry(makeTransferUnit())]);
    executeBatch.mockResolvedValueOnce({
      createdPlaceholderCount: 0,
      details: [],
      failureCount: 1,
      holderMissingCount: 0,
      resolvedHolderMapping: {},
      successCount: 0,
      unitResults: [failed("账户已归档。")],
    });

    await service.runJob({ deadline: far(), jobId });

    expect(executeBatch).toHaveBeenCalledOnce();
    expect(wait).not.toHaveBeenCalled();
    expect(fake.units[0].result).toMatchObject({
      attempts: 0,
      retryable: false,
      status: "failed",
    });
  });
});

describe("retryFailed 与 getFailedRows", () => {
  async function finishWithOneFailure() {
    const transfer = makeTransferUnit({ rowNumber: 3 });
    const context = await startWith([
      entry(makeTransferUnit()),
      entry(transfer),
    ]);
    executeBatch.mockResolvedValueOnce({
      createdPlaceholderCount: 0,
      details: [],
      failureCount: 1,
      holderMissingCount: 0,
      resolvedHolderMapping: {},
      successCount: 1,
      unitResults: [succeeded("r"), failed("账户已归档。")],
    });
    await context.service.runJob({ deadline: far(), jobId });
    return { ...context, transfer };
  }

  it("下载失败的行时返回失败单元与原因", async () => {
    const { service, transfer } = await finishWithOneFailure();

    expect(await service.getFailedRows(jobId)).toEqual({
      fileName: "随手记.xlsx",
      rows: [{ reason: "账户已归档。", unit: transfer }],
    });
  });

  it("只把失败的单元改回待执行，任务重新进行，再跑时只执行失败的部分", async () => {
    const { fake, service } = await finishWithOneFailure();

    await service.retryFailed(jobId);

    expect(fake.job).toMatchObject({ failureCount: 0, status: "running" });
    await service.runJob({ deadline: far(), jobId });
    expect(executeBatch).toHaveBeenCalledTimes(2);
    expect(executeBatch.mock.calls[1][0].units).toHaveLength(1);
    expect(fake.job).toMatchObject({
      failureCount: 0,
      status: "completed",
      successCount: 2,
    });
  });

  it("账本上已有别的导入在进行时不重试", async () => {
    const { fake, service } = await finishWithOneFailure();
    vi.mocked(fake.repository.findRunningJob).mockResolvedValueOnce(
      makeJob({ id: "00000000-0000-4000-8000-000000000072" }),
    );

    await expect(service.retryFailed(jobId)).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect(fake.repository.resetFailedUnits).not.toHaveBeenCalled();
  });

  it("没有失败或还没结束的任务不做任何事", async () => {
    const { fake, service } = setup(makeJob({ status: "running" }));

    await service.retryFailed(jobId);

    expect(fake.repository.resetFailedUnits).not.toHaveBeenCalled();
    expect(fake.repository.restartJob).not.toHaveBeenCalled();
  });
});

describe("导入记录与撤回", () => {
  it("导入记录按最近 30 天读取", async () => {
    vi.spyOn(Date, "now").mockReturnValue(
      Date.parse("2026-12-31T00:00:00.000Z"),
    );
    const { fake, service } = setup(makeJob({ status: "completed" }));

    expect(await service.listJobs()).toEqual([
      expect.objectContaining({ id: jobId, status: "completed" }),
    ]);
    expect(fake.repository.listJobs).toHaveBeenCalledWith(
      ledgerId,
      "2026-12-01T00:00:00.000Z",
    );
    vi.mocked(Date.now).mockRestore();
  });

  it("撤回时分批删除，删完为止", async () => {
    const { fake, service } = setup(makeJob({ status: "completed" }));
    vi.mocked(fake.repository.undoBatch)
      .mockResolvedValueOnce(150)
      .mockResolvedValueOnce(50)
      .mockResolvedValueOnce(0);

    expect(await service.undoJob({ deadline: far(), jobId })).toEqual({
      remaining: 0,
    });
    expect(fake.repository.undoBatch).toHaveBeenCalledTimes(3);
    expect(fake.repository.undoBatch).toHaveBeenCalledWith(
      jobId,
      importJobUndoBatchSize,
    );
  });

  it("到截止时间还没删完时返回剩余笔数", async () => {
    const { fake, service } = setup(makeJob({ status: "completed" }));
    vi.mocked(fake.repository.undoBatch).mockResolvedValue(80);

    expect(await service.undoJob({ deadline: 0, jobId })).toEqual({
      remaining: 80,
    });
    expect(fake.repository.undoBatch).toHaveBeenCalledOnce();
  });

  it("别的账本的任务不能撤回", async () => {
    const { fake, service } = setup(
      makeJob({ ledgerId: "00000000-0000-4000-8000-000000000099" }),
    );

    await expect(
      service.undoJob({ deadline: far(), jobId }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(fake.repository.undoBatch).not.toHaveBeenCalled();
  });

  it("已撤回的任务不再重试", async () => {
    const { fake, service } = setup(
      makeJob({
        failureCount: 2,
        status: "completed",
        undoneAt: "2026-12-21T00:00:00.000Z",
      }),
    );

    await service.retryFailed(jobId);

    expect(fake.repository.resetFailedUnits).not.toHaveBeenCalled();
  });
});

describe("stopJob 与 getJobView", () => {
  it("只停止进行中的任务", async () => {
    const { fake, service } = setup(makeJob({ status: "completed" }));

    await service.stopJob(jobId);

    expect(fake.repository.finish).not.toHaveBeenCalled();
  });

  it("失败与提示换成明细；随手记按原文件的表名与行号显示", async () => {
    const { service } = await startWith([
      entry(makeTransferUnit({ rowNumber: 5 }), {
        rowOrigins: [{ rowNumber: 9, sheetLabel: "转账" }],
      }),
      entry(makeTransferUnit({ rowNumber: 6 })),
    ]);
    executeBatch.mockResolvedValueOnce({
      createdPlaceholderCount: 0,
      details: [],
      failureCount: 1,
      holderMissingCount: 1,
      resolvedHolderMapping: {},
      successCount: 1,
      unitResults: [failed("账户已归档。"), succeeded("r", "未匹配持有人")],
    });
    await service.runJob({ deadline: far(), jobId });

    expect((await service.getJobView(jobId)).details).toEqual([
      {
        reason: "账户已归档。",
        retryable: false,
        rowNumbers: [9],
        sheet: "transfer",
        sheetLabel: "转账",
        status: "failed",
      },
      {
        reason: "未匹配持有人",
        rowNumbers: [6],
        sheet: "transfer",
        status: "holderMissing",
      },
    ]);
  });

  it("没有进行中的任务时返回 null", async () => {
    const { service } = setup(makeJob({ status: "completed" }));

    expect(await service.getRunningJob()).toBeNull();
  });
});
