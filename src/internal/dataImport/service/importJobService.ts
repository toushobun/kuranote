import type {
  ImportJobDetail,
  ImportJobFailedRow,
  ImportJobSource,
  ImportJobSummary,
  ImportJobUndoSummary,
  ImportJobView,
} from "internal/dataImport/entity/importJob";
import type { ImportExecutionUnit } from "internal/dataImport/entity/importRow";
import type { ImportUnitResult } from "internal/dataImport/entity/importExecution";
import {
  dataImportErrorCodes,
  dataImportErrorMessages,
  dataImportExecutionErrorMessages,
  importJobMessages,
} from "internal/dataImport/errors";
import {
  type ImportJobIssueUnit,
  type ImportJobRecord,
  type ImportJobRepository,
  type ImportJobUnitRecord,
  type ImportJobUnitResult,
} from "internal/dataImport/repository/importJobRepository";
import {
  importBatchSize,
  importJobAutoRetryCount,
  importJobHistoryDays,
  importJobPayloadFileName,
  importJobPhotoChunkFileName,
  importJobRunMaxDurationSeconds,
  importJobUndoBatchSize,
} from "internal/dataImport/schema";
import type { DataImportExecutionService } from "internal/dataImport/service/dataImportExecutionService";
import { getImportIncomeLinkFeatureIssue } from "internal/dataImport/util/importIncomeLinks";
import { isRetryableError } from "internal/shared/errors/retryableError";
import { parseImportJobPayload } from "internal/dataImport/util/parseImportJobPayload";
import {
  AppError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";

/** 临时问题自动重试前稍等一下，避免在同一个故障里连续用完重试次数。 */
const retryDelayMilliseconds = 3000;

/**
 * 执行者开始和每批结束时续租，租约到期前其他请求不能接手。
 * 一批可能要好几分钟（第一批要新建账户、分类、商家），租约比执行入口能活的最长时间
 * （maxDuration）再长一些，保证执行者还活着时租约不会过期、不会有两个执行者同时导入同一批。
 * 执行者异常退出时，最多等这么久就能由进度页接手。
 */
export const importJobLeaseMilliseconds =
  (importJobRunMaxDurationSeconds + 120) * 1000;

export type ImportJobPhotoUploader = (input: {
  full: Uint8Array;
  height: number;
  ledgerId: string;
  thumbnail: Uint8Array;
  width: number;
}) => Promise<string>;

export type RunImportJobResult =
  /** 另一个执行者正在处理，或任务已经结束。 */
  | { state: "idle" }
  /** 到了时间预算还有没处理的部分，需要再次触发。 */
  | { state: "remaining" }
  | { state: "finished" };

export interface ImportJobService {
  /** 建任务并返回浏览器上传导入内容的目录（`<user_id>/<job_id>`）。 */
  createJob(input: {
    fileName: string;
    photoChunkCount: number;
    source: ImportJobSource;
  }): Promise<{ folder: string; jobId: string }>;
  /** 读取已上传的导入内容、校验后写入单元，任务进入「导入中」。 */
  startJob(jobId: string): Promise<void>;
  /** 在截止时间前逐批执行；同一任务同时只有一个执行者。 */
  runJob(input: {
    deadline: number;
    jobId: string;
  }): Promise<RunImportJobResult>;
  stopJob(jobId: string): Promise<void>;
  /** 「重试失败的 N 笔」：失败单元改回待执行，任务回到「导入中」。 */
  retryFailed(jobId: string): Promise<void>;
  /** 「下载失败的行」。 */
  getFailedRows(
    jobId: string,
  ): Promise<{ fileName: string; rows: ImportJobFailedRow[] }>;
  getJobView(jobId: string): Promise<ImportJobView>;
  getRunningJob(): Promise<ImportJobSummary | null>;
  /** 导入记录：最近 30 天本人在当前账本的导入，新的在前。 */
  listJobs(): Promise<ImportJobSummary[]>;
  getUndoSummary(jobId: string): Promise<ImportJobUndoSummary>;
  /**
   * 撤回这次导入：分批删除本次导入的记录（余额随之恢复），到截止时间还没删完时
   * 返回剩余笔数，再次调用会接着删。
   */
  undoJob(input: { deadline: number; jobId: string }): Promise<{
    remaining: number;
  }>;
}

type Dependencies = {
  executionService: Pick<DataImportExecutionService, "executeBatch">;
  importJobRepository: ImportJobRepository;
  ledgerId: string;
  logger: Logger;
  specialStatusEnabled: boolean;
  uploadPhoto: ImportJobPhotoUploader;
  userId: string;
  /** 测试里替换掉自动重试前的等待。 */
  wait?: (milliseconds: number) => Promise<void>;
};

function sleep(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

export function importJobFolder(userId: string, jobId: string) {
  return `${userId}/${jobId}`;
}

function toSummary(job: ImportJobRecord): ImportJobSummary {
  return {
    createdAt: job.createdAt,
    createdPlaceholderCount: job.createdPlaceholderCount,
    failureCount: job.failureCount,
    fileName: job.fileName,
    finishedAt: job.finishedAt,
    holderMissingCount: job.holderMissingCount,
    id: job.id,
    photoDoneCount: job.photoDoneCount,
    photoTotal: job.photoTotal,
    source: job.source,
    status: job.status,
    successCount: job.successCount,
    totalCount: job.totalCount,
    executing:
      job.leaseUntil !== null && Date.parse(job.leaseUntil) > Date.now(),
    undoStartedAt: job.undoStartedAt,
    undoneAt: job.undoneAt,
  };
}

/** 失败或带提示的单元换成进度页的明细；随手记按原文件的表名与行号显示。 */
function toDetails(unit: ImportJobIssueUnit): ImportJobDetail[] {
  const entries: Pick<ImportJobDetail, "reason" | "retryable" | "status">[] =
    [];
  if (unit.status === "failed" && unit.reason)
    entries.push({
      reason: unit.reason,
      retryable: unit.retryable,
      status: "failed",
    });
  if (unit.status === "succeeded" && unit.warning)
    entries.push({ reason: unit.warning, status: "holderMissing" });
  return entries.flatMap((entry) =>
    unit.rowOrigins?.length
      ? unit.rowOrigins.map((origin) => ({
          ...entry,
          rowNumbers: [origin.rowNumber],
          sheet: unit.kind,
          sheetLabel: origin.sheetLabel,
        }))
      : [{ ...entry, rowNumbers: unit.rowNumbers, sheet: unit.kind }],
  );
}

function failedResult(reason: string, retryable: boolean): ImportUnitResult {
  return { reason, retryable, status: "failed" };
}

export function createImportJobService({
  executionService,
  importJobRepository: repository,
  ledgerId,
  logger,
  specialStatusEnabled,
  uploadPhoto,
  userId,
  wait = sleep,
}: Dependencies): ImportJobService {
  async function requireJob(jobId: string) {
    const job = await repository.findJob(jobId);
    // RLS 只返回本人的任务；再确认属于当前账本，切换账本后不能操作别的账本的任务。
    if (!job || job.ledgerId !== ledgerId) {
      throw new NotFoundError(
        "import_job_not_found",
        importJobMessages.notFound,
      );
    }
    return job;
  }

  function filePath(job: ImportJobRecord, fileName: string) {
    return `${importJobFolder(job.createdBy, job.id)}/${fileName}`;
  }

  /** 照片按需下载整块，同一次执行里缓存复用。 */
  function createPhotoReader(job: ImportJobRecord) {
    const chunks = new Map<number, Promise<Uint8Array>>();
    return (chunk: number, [offset, length]: [number, number]) => {
      let bytes = chunks.get(chunk);
      if (!bytes) {
        bytes = repository.downloadFile(
          filePath(job, importJobPhotoChunkFileName(chunk)),
        );
        chunks.set(chunk, bytes);
      }
      return bytes.then((data) => {
        if (offset + length > data.byteLength) throw new Error("photo range");
        return data.subarray(offset, offset + length);
      });
    };
  }

  async function attachPhotos(
    units: ImportJobUnitRecord[],
    readPhoto: ReturnType<typeof createPhotoReader>,
  ) {
    const prepared: {
      record: ImportJobUnitRecord;
      unit: ImportExecutionUnit;
    }[] = [];
    const photoFailures = new Map<number, ImportUnitResult>();
    let uploaded = 0;
    for (const record of units) {
      if (record.photoFailed) {
        photoFailures.set(
          record.seq,
          // 浏览器压缩失败的照片重试也一样，需要换一张照片。
          failedResult(
            dataImportExecutionErrorMessages.photoUploadFailed,
            false,
          ),
        );
        continue;
      }
      if (record.photos.length === 0 || record.unit.kind !== "incomeExpense") {
        prepared.push({ record, unit: record.unit });
        continue;
      }
      try {
        const attachmentIds: string[] = [];
        for (const photo of record.photos) {
          attachmentIds.push(
            await uploadPhoto({
              full: await readPhoto(photo.chunk, photo.full),
              height: photo.height,
              ledgerId,
              thumbnail: await readPhoto(photo.chunk, photo.thumbnail),
              width: photo.width,
            }),
          );
          uploaded += 1;
        }
        prepared.push({
          record,
          unit: {
            group: { ...record.unit.group, attachmentIds },
            kind: "incomeExpense",
          },
        });
      } catch {
        // 一张失败就跳过整笔账单；已上传的草稿由现有定时清理回收。
        photoFailures.set(
          record.seq,
          failedResult(
            dataImportExecutionErrorMessages.photoUploadFailed,
            true,
          ),
        );
      }
    }
    return { photoFailures, prepared, uploaded };
  }

  async function runBatch(
    job: ImportJobRecord,
    units: ImportJobUnitRecord[],
    readPhoto: ReturnType<typeof createPhotoReader>,
  ) {
    const { photoFailures, prepared, uploaded } = await attachPhotos(
      units,
      readPhoto,
    );
    let unitResults: ImportUnitResult[] = [];
    let createdPlaceholderCount = 0;
    let createdExpenseItemIds: Record<string, string> = {};
    let resolvedHolderMapping = job.holderMapping;
    if (prepared.length > 0) {
      try {
        const output = await executionService.executeBatch({
          holderMapping: job.holderMapping,
          ledgerId,
          previousExpenseItemIds: job.expenseItemIds,
          timeZoneOffsetMinutes: job.timeZoneOffsetMinutes,
          units: prepared.map(({ unit }) => unit),
          userId,
        });
        unitResults = output.unitResults;
        createdPlaceholderCount = output.createdPlaceholderCount;
        createdExpenseItemIds = output.createdExpenseItemIds ?? {};
        resolvedHolderMapping = output.resolvedHolderMapping;
      } catch (error) {
        // 整批被拒（持有人映射失效等）：这一批全部记为失败，继续下一批。
        const reason =
          error instanceof AppError
            ? error.message
            : dataImportErrorMessages[dataImportErrorCodes.executionFailed];
        if (!(error instanceof AppError)) {
          logger.error("[dataImport] import job batch failed unexpectedly", {
            errorName: error instanceof Error ? error.name : "unknown",
            jobId: job.id,
            ledgerId,
          });
        }
        const retryable = isRetryableError(error);
        unitResults = prepared.map(() => failedResult(reason, retryable));
      }
    }
    const resultBySeq = new Map(photoFailures);
    prepared.forEach(({ record }, index) => {
      resultBySeq.set(
        record.seq,
        unitResults[index] ??
          failedResult(dataImportExecutionErrorMessages.rowFailed, true),
      );
    });
    const results = units.map((record): ImportJobUnitResult => {
      const result =
        resultBySeq.get(record.seq) ??
        failedResult(dataImportExecutionErrorMessages.rowFailed, true);
      if (result.status === "succeeded") {
        return {
          attempts: record.attempts,
          reason: null,
          retryable: false,
          seq: record.seq,
          status: "succeeded",
          transactionRecordId: result.recordId,
          warning: result.warning,
        };
      }
      // 临时问题留在待执行，下一批自动重试；次数用完才记为失败。
      const retryLater =
        result.retryable && record.attempts < importJobAutoRetryCount;
      return {
        attempts: retryLater ? record.attempts + 1 : record.attempts,
        reason: result.reason,
        retryable: result.retryable,
        seq: record.seq,
        status: retryLater ? "pending" : "failed",
        transactionRecordId: null,
        warning: null,
      };
    });
    await repository.saveUnitResults(job.id, results);
    const successCount = results.filter(
      (result) => result.status === "succeeded",
    ).length;
    const failureCount = results.filter(
      (result) => result.status === "failed",
    ).length;
    await repository.updateProgress(job, {
      createdPlaceholderCountDelta: createdPlaceholderCount,
      expenseItemIds: { ...job.expenseItemIds, ...createdExpenseItemIds },
      failureCountDelta: failureCount,
      holderMapping: resolvedHolderMapping,
      holderMissingCountDelta: results.filter((result) => result.warning)
        .length,
      leaseUntil: new Date(
        Date.now() + importJobLeaseMilliseconds,
      ).toISOString(),
      photoDoneCountDelta: uploaded,
      successCountDelta: successCount,
    });
    return results.some((result) => result.status === "pending");
  }

  return {
    async createJob({ fileName, photoChunkCount, source }) {
      await repository.deletePreparingJobs(ledgerId, userId);
      const jobId = await repository.insertJob({
        fileName,
        ledgerId,
        photoChunkCount,
        source,
        userId,
      });
      return { folder: importJobFolder(userId, jobId), jobId };
    },

    async startJob(jobId) {
      const job = await requireJob(jobId);
      if (job.status !== "preparing") return;
      let json: unknown;
      try {
        const bytes = await repository.downloadFile(
          filePath(job, importJobPayloadFileName),
        );
        json = JSON.parse(new TextDecoder().decode(bytes));
      } catch (error) {
        if (error instanceof AppError) throw error;
        json = null;
      }
      const parsed = parseImportJobPayload(json);
      if (!parsed.ok) {
        throw new ValidationError(
          dataImportErrorCodes.executionInvalid,
          dataImportErrorMessages[dataImportErrorCodes.executionInvalid],
        );
      }
      const { holderMapping, timeZoneOffsetMinutes, units } = parsed.value;
      if (
        units.some((entry) =>
          entry.photos.some((photo) => photo.chunk >= job.photoChunkCount),
        )
      ) {
        throw new ValidationError(
          dataImportErrorCodes.executionInvalid,
          dataImportErrorMessages[dataImportErrorCodes.executionInvalid],
        );
      }
      const featureIssue = getImportIncomeLinkFeatureIssue(
        units.map((entry) => entry.unit),
        specialStatusEnabled,
      );
      if (featureIssue) {
        throw new ValidationError(
          dataImportErrorCodes.referenceInvalid,
          featureIssue,
        );
      }
      await repository.insertUnits(job.id, units);
      await repository.markRunning(job.id, {
        holderMapping,
        photoTotal: units.reduce(
          (total, entry) => total + entry.photos.length,
          0,
        ),
        timeZoneOffsetMinutes,
        totalCount: units.length,
      });
    },

    async runJob({ deadline, jobId }) {
      const now = new Date();
      const claimed = await repository.claimLease(
        jobId,
        now,
        new Date(now.getTime() + importJobLeaseMilliseconds),
      );
      if (!claimed) return { state: "idle" };
      let job = await requireJob(jobId);
      const readPhoto = createPhotoReader(job);
      // 执行入口到 maxDuration 会被强制结束，写了一半的批次下次会重做、记录重复。
      // 按目前最慢的一批估算，来不及写完就不开始下一批，交给接力。
      let slowestBatchMilliseconds = 0;
      while (Date.now() + slowestBatchMilliseconds < deadline) {
        if (job.status !== "running") {
          // 停止时正在写的这一批已写完：放开租约，进度页据此不再等待。
          await repository.updateProgress(job, { leaseUntil: null });
          return { state: "idle" };
        }
        const units = await repository.listPendingUnits(
          job.id,
          importBatchSize,
        );
        if (units.length === 0) {
          await repository.finish(job.id, "completed");
          return { state: "finished" };
        }
        const batchStartedAt = Date.now();
        const hasRetry = await runBatch(job, units, readPhoto);
        slowestBatchMilliseconds = Math.max(
          slowestBatchMilliseconds,
          Date.now() - batchStartedAt,
        );
        if (hasRetry) await wait(retryDelayMilliseconds);
        job = await requireJob(jobId);
      }
      // 放开租约，让接力的请求立即接手。
      await repository.updateProgress(job, { leaseUntil: null });
      return { state: "remaining" };
    },

    async stopJob(jobId) {
      const job = await requireJob(jobId);
      if (job.status === "running" || job.status === "preparing")
        await repository.finish(job.id, "stopped");
    },

    async retryFailed(jobId) {
      const job = await requireJob(jobId);
      if (
        job.status !== "completed" ||
        job.failureCount === 0 ||
        job.undoneAt !== null
      )
        return;
      // 先确认账本没有别的导入在进行，再改回失败的单元。
      if (await repository.findRunningJob(ledgerId)) {
        throw new ConflictError(
          "import_job_running",
          importJobMessages.alreadyRunning,
        );
      }
      await repository.resetFailedUnits(job.id);
      await repository.restartJob(job.id);
    },

    async getFailedRows(jobId) {
      const job = await requireJob(jobId);
      return {
        fileName: job.fileName,
        rows: await repository.listFailedUnits(job.id),
      };
    },

    async getJobView(jobId) {
      const job = await requireJob(jobId);
      const issues = await repository.listIssueUnits(job.id);
      return { ...toSummary(job), details: issues.flatMap(toDetails) };
    },

    async getRunningJob() {
      const job = await repository.findRunningJob(ledgerId);
      return job ? toSummary(job) : null;
    },

    async listJobs() {
      const since = new Date(
        Date.now() - importJobHistoryDays * 24 * 60 * 60 * 1000,
      ).toISOString();
      const jobs = await repository.listJobs(ledgerId, since);
      return jobs.map(toSummary);
    },

    async getUndoSummary(jobId) {
      const job = await requireJob(jobId);
      return repository.getUndoSummary(job.id);
    },

    async undoJob({ deadline, jobId }) {
      const job = await requireJob(jobId);
      let remaining = await repository.undoBatch(
        job.id,
        importJobUndoBatchSize,
      );
      while (remaining > 0 && Date.now() < deadline) {
        remaining = await repository.undoBatch(job.id, importJobUndoBatchSize);
      }
      return { remaining };
    },
  };
}
