import type {
  ImportJobDetail,
  ImportJobSource,
  ImportJobSummary,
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
} from "internal/dataImport/repository/importJobRepository";
import {
  importBatchSize,
  importJobPayloadFileName,
  importJobPhotoChunkFileName,
} from "internal/dataImport/schema";
import type { DataImportExecutionService } from "internal/dataImport/service/dataImportExecutionService";
import { getImportIncomeLinkFeatureIssue } from "internal/dataImport/util/importIncomeLinks";
import { parseImportJobPayload } from "internal/dataImport/util/parseImportJobPayload";
import {
  AppError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";

/** 执行者每批续租；超过这个时间没有进展就允许下一次请求接手。 */
const leaseMilliseconds = 2 * 60 * 1000;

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
  getJobView(jobId: string): Promise<ImportJobView>;
  getRunningJob(): Promise<ImportJobSummary | null>;
}

type Dependencies = {
  executionService: Pick<DataImportExecutionService, "executeBatch">;
  importJobRepository: ImportJobRepository;
  ledgerId: string;
  logger: Logger;
  specialStatusEnabled: boolean;
  uploadPhoto: ImportJobPhotoUploader;
  userId: string;
};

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
  };
}

/** 失败或带提示的单元换成进度页的明细；随手记按原文件的表名与行号显示。 */
function toDetails(unit: ImportJobIssueUnit): ImportJobDetail[] {
  const entries: { reason: string; status: ImportJobDetail["status"] }[] = [];
  if (unit.status === "failed" && unit.reason)
    entries.push({ reason: unit.reason, status: "failed" });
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

function failedResult(reason: string): ImportUnitResult {
  return { reason, status: "failed" };
}

export function createImportJobService({
  executionService,
  importJobRepository: repository,
  ledgerId,
  logger,
  specialStatusEnabled,
  uploadPhoto,
  userId,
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
          failedResult(dataImportExecutionErrorMessages.photoUploadFailed),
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
          failedResult(dataImportExecutionErrorMessages.photoUploadFailed),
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
        unitResults = prepared.map(() => failedResult(reason));
      }
    }
    const resultBySeq = new Map(photoFailures);
    prepared.forEach(({ record }, index) => {
      resultBySeq.set(
        record.seq,
        unitResults[index] ??
          failedResult(dataImportExecutionErrorMessages.rowFailed),
      );
    });
    const results = units.map((record) => {
      const result =
        resultBySeq.get(record.seq) ??
        failedResult(dataImportExecutionErrorMessages.rowFailed);
      return result.status === "succeeded"
        ? {
            reason: null,
            seq: record.seq,
            status: "succeeded" as const,
            transactionRecordId: result.recordId,
            warning: result.warning,
          }
        : {
            reason: result.reason,
            seq: record.seq,
            status: "failed" as const,
            transactionRecordId: null,
            warning: null,
          };
    });
    await repository.saveUnitResults(job.id, results);
    const successCount = results.filter(
      (result) => result.status === "succeeded",
    ).length;
    await repository.updateProgress(job, {
      createdPlaceholderCountDelta: createdPlaceholderCount,
      expenseItemIds: { ...job.expenseItemIds, ...createdExpenseItemIds },
      failureCountDelta: results.length - successCount,
      holderMapping: resolvedHolderMapping,
      holderMissingCountDelta: results.filter((result) => result.warning)
        .length,
      leaseUntil: new Date(Date.now() + leaseMilliseconds).toISOString(),
      photoDoneCountDelta: uploaded,
      successCountDelta: successCount,
    });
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
        new Date(now.getTime() + leaseMilliseconds),
      );
      if (!claimed) return { state: "idle" };
      let job = await requireJob(jobId);
      const readPhoto = createPhotoReader(job);
      while (Date.now() < deadline) {
        if (job.status !== "running") return { state: "idle" };
        const units = await repository.listPendingUnits(
          job.id,
          importBatchSize,
        );
        if (units.length === 0) {
          await repository.finish(job.id, "completed");
          return { state: "finished" };
        }
        await runBatch(job, units, readPhoto);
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

    async getJobView(jobId) {
      const job = await requireJob(jobId);
      const issues = await repository.listIssueUnits(job.id);
      return { ...toSummary(job), details: issues.flatMap(toDetails) };
    },

    async getRunningJob() {
      const job = await repository.findRunningJob(ledgerId);
      return job ? toSummary(job) : null;
    },
  };
}
