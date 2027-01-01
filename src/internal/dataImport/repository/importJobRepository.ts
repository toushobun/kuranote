import { z } from "zod";

import {
  importJobSources,
  importJobStatuses,
  type ImportJobFailedRow,
  type ImportJobPhotoRef,
  type ImportJobRowOrigin,
  type ImportJobSource,
  type ImportJobStatus,
  type ImportJobSummary,
  type ImportJobUndoSummary,
} from "internal/dataImport/entity/importJob";
import type { ImportExecutionUnit } from "internal/dataImport/entity/importRow";
import { importJobMessages } from "internal/dataImport/errors";
import {
  importHolderMappingSchema,
  importJobFileBucket,
  type ImportHolderMapping,
} from "internal/dataImport/schema";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";

const jobColumns =
  "id,ledger_id,created_by,source,file_name,status,holder_mapping,expense_item_ids,time_zone_offset_minutes,photo_chunk_count,photo_total,photo_done_count,total_count,success_count,failure_count,holder_missing_count,created_placeholder_count,lease_until,created_at,finished_at,undo_started_at,undone_at";

const jobRowSchema = z.object({
  created_at: z.string(),
  created_by: z.string().uuid(),
  created_placeholder_count: z.number().int(),
  expense_item_ids: z.record(z.string(), z.string()),
  failure_count: z.number().int(),
  file_name: z.string(),
  finished_at: z.string().nullable(),
  holder_mapping: importHolderMappingSchema,
  holder_missing_count: z.number().int(),
  id: z.string().uuid(),
  lease_until: z.string().nullable(),
  ledger_id: z.string().uuid(),
  photo_chunk_count: z.number().int(),
  photo_done_count: z.number().int(),
  photo_total: z.number().int(),
  source: z.enum(importJobSources),
  status: z.enum(importJobStatuses),
  success_count: z.number().int(),
  time_zone_offset_minutes: z.number().int(),
  total_count: z.number().int(),
  undo_started_at: z.string().nullable(),
  undone_at: z.string().nullable(),
});

/** 任务表的一行；`executing` 由租约换算，不存表。 */
export type ImportJobRecord = Omit<ImportJobSummary, "executing"> & {
  createdBy: string;
  expenseItemIds: Record<string, string>;
  /** 执行服务每批仍会重新校验映射里的成员。 */
  holderMapping: ImportHolderMapping;
  leaseUntil: string | null;
  ledgerId: string;
  photoChunkCount: number;
  timeZoneOffsetMinutes: number;
};

export type ImportJobUnitRecord = {
  /** 已自动重试的次数。 */
  attempts: number;
  photoFailed: boolean;
  photos: ImportJobPhotoRef[];
  rowOrigins: ImportJobRowOrigin[] | null;
  seq: number;
  unit: ImportExecutionUnit;
};

export type ImportJobUnitResult = {
  attempts: number;
  reason: string | null;
  retryable: boolean;
  seq: number;
  /** pending：临时问题，留给下一批自动重试。 */
  status: "failed" | "pending" | "succeeded";
  transactionRecordId: string | null;
  warning: string | null;
};

/** 进度页用：失败或带提示的单元，只取行号等少量字段。 */
export type ImportJobIssueUnit = {
  kind: ImportExecutionUnit["kind"];
  reason: string | null;
  retryable: boolean;
  rowNumbers: number[];
  rowOrigins: ImportJobRowOrigin[] | null;
  status: "failed" | "pending" | "succeeded";
  warning: string | null;
};

export type ImportJobProgressPatch = {
  createdPlaceholderCountDelta?: number;
  expenseItemIds?: Record<string, string>;
  failureCountDelta?: number;
  holderMapping?: ImportHolderMapping;
  holderMissingCountDelta?: number;
  leaseUntil?: string | null;
  photoDoneCountDelta?: number;
  successCountDelta?: number;
};

export interface ImportJobRepository {
  /** 丢弃本人在该账本里还没开始执行的任务（上传中途离开等）。 */
  deletePreparingJobs(ledgerId: string, userId: string): Promise<void>;
  insertJob(input: {
    fileName: string;
    ledgerId: string;
    photoChunkCount: number;
    source: ImportJobSource;
    userId: string;
  }): Promise<string>;
  findJob(jobId: string): Promise<ImportJobRecord | null>;
  findRunningJob(ledgerId: string): Promise<ImportJobRecord | null>;
  insertUnits(
    jobId: string,
    units: Omit<ImportJobUnitRecord, "attempts" | "seq">[],
  ): Promise<void>;
  /** preparing → running；同一账本已有导入在进行时抛出 ConflictError。 */
  markRunning(
    jobId: string,
    input: {
      holderMapping: ImportHolderMapping;
      photoTotal: number;
      timeZoneOffsetMinutes: number;
      totalCount: number;
    },
  ): Promise<void>;
  /** 租约空闲或已过期时占用，返回是否占用成功。 */
  claimLease(jobId: string, now: Date, until: Date): Promise<boolean>;
  listPendingUnits(
    jobId: string,
    limit: number,
  ): Promise<ImportJobUnitRecord[]>;
  saveUnitResults(jobId: string, results: ImportJobUnitResult[]): Promise<void>;
  /** 计数按增量更新：先读后写，调用方持有租约，不会并发。 */
  updateProgress(
    job: ImportJobRecord,
    patch: ImportJobProgressPatch,
  ): Promise<void>;
  finish(
    jobId: string,
    status: Extract<ImportJobStatus, "completed" | "stopped">,
  ): Promise<void>;
  listIssueUnits(jobId: string): Promise<ImportJobIssueUnit[]>;
  /** 「下载失败的行」：失败单元的内容与原因。 */
  listFailedUnits(jobId: string): Promise<ImportJobFailedRow[]>;
  /** 「重试失败的 N 笔」：失败单元改回待执行，返回改回的笔数。 */
  resetFailedUnits(jobId: string): Promise<number>;
  /** completed → running，失败笔数清零；同一账本已有导入在进行时抛出 ConflictError。 */
  restartJob(jobId: string): Promise<void>;
  /** 导入记录：本人在该账本 since 之后开始的导入，新的在前（不含上传中的）。 */
  listJobs(ledgerId: string, since: string): Promise<ImportJobRecord[]>;
  getUndoSummary(jobId: string): Promise<ImportJobUndoSummary>;
  /** 撤回这次导入：最多删 limit 笔，返回剩余笔数；删完时记下撤回时间。 */
  undoBatch(jobId: string, limit: number): Promise<number>;
  downloadFile(path: string): Promise<Uint8Array>;
}

const issueUnitRowSchema = z.object({
  kind: z.enum(["incomeExpense", "transfer", "balanceAdjustment"]),
  group_rows: z.array(z.number().int()).nullable(),
  reason: z.string().nullable(),
  retryable: z.boolean(),
  row_number: z.number().int().nullable(),
  row_origins: z
    .array(z.object({ rowNumber: z.number().int(), sheetLabel: z.string() }))
    .nullable(),
  status: z.enum(["pending", "succeeded", "failed"]),
  warning: z.string().nullable(),
});

const unitRowSchema = z.object({
  attempts: z.number().int(),
  photo_failed: z.boolean(),
  photos: z.array(
    z.object({
      chunk: z.number().int(),
      full: z.tuple([z.number().int(), z.number().int()]),
      height: z.number().int(),
      thumbnail: z.tuple([z.number().int(), z.number().int()]),
      width: z.number().int(),
    }),
  ),
  row_origins: z
    .array(z.object({ rowNumber: z.number().int(), sheetLabel: z.string() }))
    .nullable(),
  seq: z.number().int(),
  // 写入前已用执行单元 schema 校验，这里只确认是对象。
  unit: z.custom<ImportExecutionUnit>(
    (value) => typeof value === "object" && value !== null,
  ),
});

const insertChunkSize = 500;
/** 导入记录页最多显示的笔数（30 天内）。 */
const importJobHistoryLimit = 100;

const undoSummaryRowSchema = z.object({
  edited_count: z.number().int(),
  linked_count: z.number().int(),
  photo_count: z.number().int(),
  record_count: z.number().int(),
});

const undoBusinessErrorMessages = {
  get import_job_not_finished() {
    return importJobMessages.undoNotFinished;
  },
  get import_job_not_found() {
    return importJobMessages.notFound;
  },
  get import_undo_account_archived() {
    return importJobMessages.undoAccountArchived;
  },
  get import_undo_expired() {
    return importJobMessages.undoExpired;
  },
} as const;
type UndoBusinessErrorCode = keyof typeof undoBusinessErrorMessages;
const selectPageSize = 1000;

const failedUnitRowSchema = z.object({
  reason: z.string().nullable(),
  // 写入前已用执行单元 schema 校验，这里只确认是对象。
  unit: z.custom<ImportExecutionUnit>(
    (value) => typeof value === "object" && value !== null,
  ),
});

function toJobRecord(row: z.infer<typeof jobRowSchema>): ImportJobRecord {
  return {
    createdAt: row.created_at,
    createdBy: row.created_by,
    createdPlaceholderCount: row.created_placeholder_count,
    expenseItemIds: row.expense_item_ids,
    failureCount: row.failure_count,
    fileName: row.file_name,
    finishedAt: row.finished_at,
    holderMapping: row.holder_mapping,
    holderMissingCount: row.holder_missing_count,
    id: row.id,
    leaseUntil: row.lease_until,
    ledgerId: row.ledger_id,
    photoChunkCount: row.photo_chunk_count,
    photoDoneCount: row.photo_done_count,
    photoTotal: row.photo_total,
    source: row.source,
    status: row.status,
    successCount: row.success_count,
    timeZoneOffsetMinutes: row.time_zone_offset_minutes,
    totalCount: row.total_count,
    undoStartedAt: row.undo_started_at,
    undoneAt: row.undone_at,
  };
}

export function createSupabaseImportJobRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): ImportJobRepository {
  function fail(
    operation: string,
    message: string = importJobMessages.loadFailed,
  ) {
    logger.error("[dataImport] import job operation failed", { operation });
    return toRepositoryError("import_job_operation_failed", message);
  }

  /** 撤回的业务错误换成用户看得懂的提示，其他一律兜底。 */
  function undoError(
    operation: string,
    error: { details?: string | null; message?: string | null } | null,
  ) {
    const code = [error?.details, error?.message].find(
      (value): value is UndoBusinessErrorCode =>
        typeof value === "string" && value in undoBusinessErrorMessages,
    );
    if (code === "import_job_not_found")
      return new NotFoundError(code, undoBusinessErrorMessages[code]);
    if (code) return new ValidationError(code, undoBusinessErrorMessages[code]);
    return fail(operation, importJobMessages.undoFailed);
  }

  function parseJob(data: unknown, operation: string) {
    const parsed = jobRowSchema.safeParse(data);
    if (!parsed.success) throw fail(operation);
    return toJobRecord(parsed.data);
  }

  /** PostgREST 每次最多返回 1000 行，按页读完。 */
  async function selectAllPages(
    operation: string,
    query: (
      from: number,
      to: number,
    ) => PromiseLike<{ data: unknown[] | null; error: unknown }>,
  ) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += selectPageSize) {
      const { data, error } = await query(from, from + selectPageSize - 1);
      if (error) throw fail(operation);
      rows.push(...(data ?? []));
      if ((data?.length ?? 0) < selectPageSize) return rows;
    }
  }

  return {
    async deletePreparingJobs(ledgerId, userId) {
      const { error } = await supabase
        .from("import_job")
        .delete()
        .eq("ledger_id", ledgerId)
        .eq("created_by", userId)
        .eq("status", "preparing");
      if (error)
        throw fail("deletePreparingJobs", importJobMessages.startFailed);
    },

    async insertJob(input) {
      const { data, error } = await supabase
        .from("import_job")
        .insert({
          created_by: input.userId,
          file_name: input.fileName,
          ledger_id: input.ledgerId,
          photo_chunk_count: input.photoChunkCount,
          source: input.source,
        })
        .select("id")
        .single();
      if (error || typeof data?.id !== "string")
        throw fail("insertJob", importJobMessages.startFailed);
      return data.id;
    },

    async findJob(jobId) {
      const { data, error } = await supabase
        .from("import_job")
        .select(jobColumns)
        .eq("id", jobId)
        .maybeSingle();
      if (error) throw fail("findJob");
      return data ? parseJob(data, "findJob") : null;
    },

    async findRunningJob(ledgerId) {
      const { data, error } = await supabase
        .from("import_job")
        .select(jobColumns)
        .eq("ledger_id", ledgerId)
        .eq("status", "running")
        .maybeSingle();
      if (error) throw fail("findRunningJob");
      return data ? parseJob(data, "findRunningJob") : null;
    },

    async insertUnits(jobId, units) {
      for (let offset = 0; offset < units.length; offset += insertChunkSize) {
        const { error } = await supabase.from("import_job_unit").insert(
          units.slice(offset, offset + insertChunkSize).map((unit, index) => ({
            job_id: jobId,
            photo_failed: unit.photoFailed,
            photos: unit.photos,
            row_origins: unit.rowOrigins,
            seq: offset + index,
            unit: unit.unit,
          })),
        );
        if (error) throw fail("insertUnits", importJobMessages.startFailed);
      }
    },

    async markRunning(
      jobId,
      { holderMapping, photoTotal, timeZoneOffsetMinutes, totalCount },
    ) {
      const { data, error } = await supabase
        .from("import_job")
        .update({
          holder_mapping: holderMapping,
          photo_total: photoTotal,
          time_zone_offset_minutes: timeZoneOffsetMinutes,
          status: "running",
          total_count: totalCount,
          updated_at: new Date().toISOString(),
        })
        .eq("id", jobId)
        .eq("status", "preparing")
        .select("id");
      if (error?.code === "23505") {
        throw new ConflictError(
          "import_job_running",
          importJobMessages.alreadyRunning,
        );
      }
      if (error || !data?.length)
        throw fail("markRunning", importJobMessages.startFailed);
    },

    async claimLease(jobId, now, until) {
      const { data, error } = await supabase
        .from("import_job")
        .update({ lease_until: until.toISOString() })
        .eq("id", jobId)
        .eq("status", "running")
        .or(`lease_until.is.null,lease_until.lt.${now.toISOString()}`)
        .select("id");
      if (error) throw fail("claimLease");
      return (data?.length ?? 0) > 0;
    },

    async listPendingUnits(jobId, limit) {
      const { data, error } = await supabase
        .from("import_job_unit")
        .select("seq,unit,photos,photo_failed,row_origins,attempts")
        .eq("job_id", jobId)
        .eq("status", "pending")
        .order("seq")
        .limit(limit);
      if (error) throw fail("listPendingUnits");
      const parsed = z.array(unitRowSchema).safeParse(data ?? []);
      if (!parsed.success) throw fail("listPendingUnits");
      return parsed.data.map((row) => ({
        attempts: row.attempts,
        photoFailed: row.photo_failed,
        photos: row.photos,
        rowOrigins: row.row_origins,
        seq: row.seq,
        unit: row.unit,
      }));
    },

    async saveUnitResults(jobId, results) {
      for (const result of results) {
        const { error } = await supabase
          .from("import_job_unit")
          .update({
            attempts: result.attempts,
            reason: result.reason,
            retryable: result.retryable,
            status: result.status,
            transaction_record_id: result.transactionRecordId,
            warning: result.warning,
          })
          .eq("job_id", jobId)
          .eq("seq", result.seq);
        if (error) throw fail("saveUnitResults");
      }
    },

    async updateProgress(job, patch) {
      const { error } = await supabase
        .from("import_job")
        .update({
          created_placeholder_count:
            job.createdPlaceholderCount +
            (patch.createdPlaceholderCountDelta ?? 0),
          expense_item_ids: patch.expenseItemIds ?? job.expenseItemIds,
          failure_count: job.failureCount + (patch.failureCountDelta ?? 0),
          holder_mapping: patch.holderMapping ?? job.holderMapping,
          holder_missing_count:
            job.holderMissingCount + (patch.holderMissingCountDelta ?? 0),
          ...(patch.leaseUntil !== undefined
            ? { lease_until: patch.leaseUntil }
            : {}),
          photo_done_count:
            job.photoDoneCount + (patch.photoDoneCountDelta ?? 0),
          success_count: job.successCount + (patch.successCountDelta ?? 0),
          updated_at: new Date().toISOString(),
        })
        .eq("id", job.id);
      if (error) throw fail("updateProgress");
    },

    async finish(jobId, status) {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("import_job")
        .update({
          finished_at: now,
          lease_until: null,
          status,
          updated_at: now,
        })
        .eq("id", jobId)
        .in("status", ["preparing", "running"]);
      if (error) throw fail("finish", importJobMessages.stopFailed);
    },

    async listIssueUnits(jobId) {
      const rows = await selectAllPages("listIssueUnits", (from, to) =>
        supabase
          .from("import_job_unit")
          .select(
            "kind:unit->>kind,group_rows:unit->group->rowNumbers,row_number:unit->row->rowNumber,reason,retryable,warning,status,row_origins",
          )
          .eq("job_id", jobId)
          .or("status.eq.failed,warning.not.is.null")
          .order("seq")
          .range(from, to),
      );
      const parsed = z.array(issueUnitRowSchema).safeParse(rows);
      if (!parsed.success) throw fail("listIssueUnits");
      return parsed.data.map((row) => ({
        kind: row.kind,
        reason: row.reason,
        retryable: row.retryable,
        rowNumbers:
          row.group_rows ?? (row.row_number === null ? [] : [row.row_number]),
        rowOrigins: row.row_origins,
        status: row.status,
        warning: row.warning,
      }));
    },

    async listFailedUnits(jobId) {
      const rows = await selectAllPages("listFailedUnits", (from, to) =>
        supabase
          .from("import_job_unit")
          .select("unit,reason")
          .eq("job_id", jobId)
          .eq("status", "failed")
          .order("seq")
          .range(from, to),
      );
      const parsed = z.array(failedUnitRowSchema).safeParse(rows);
      if (!parsed.success) throw fail("listFailedUnits");
      return parsed.data.map((row) => ({
        reason: row.reason ?? "",
        unit: row.unit,
      }));
    },

    async resetFailedUnits(jobId) {
      const { data, error } = await supabase
        .from("import_job_unit")
        .update({
          attempts: 0,
          reason: null,
          retryable: false,
          status: "pending",
        })
        .eq("job_id", jobId)
        .eq("status", "failed")
        .select("seq");
      if (error) throw fail("resetFailedUnits", importJobMessages.retryFailed);
      return data?.length ?? 0;
    },

    async restartJob(jobId) {
      const { data, error } = await supabase
        .from("import_job")
        .update({
          failure_count: 0,
          finished_at: null,
          lease_until: null,
          status: "running",
          updated_at: new Date().toISOString(),
        })
        .eq("id", jobId)
        .eq("status", "completed")
        .select("id");
      if (error?.code === "23505") {
        throw new ConflictError(
          "import_job_running",
          importJobMessages.alreadyRunning,
        );
      }
      if (error || !data?.length)
        throw fail("restartJob", importJobMessages.retryFailed);
    },

    async listJobs(ledgerId, since) {
      const { data, error } = await supabase
        .from("import_job")
        .select(jobColumns)
        .eq("ledger_id", ledgerId)
        .neq("status", "preparing")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(importJobHistoryLimit);
      if (error) throw fail("listJobs", importJobMessages.listFailed);
      return (data ?? []).map((row) => parseJob(row, "listJobs"));
    },

    async getUndoSummary(jobId) {
      const { data, error } = await supabase
        .rpc("import_job_undo_summary", { p_job_id: jobId })
        .single();
      const parsed = undoSummaryRowSchema.safeParse(data);
      if (error || !parsed.success) throw undoError("getUndoSummary", error);
      return {
        editedCount: parsed.data.edited_count,
        linkedCount: parsed.data.linked_count,
        photoCount: parsed.data.photo_count,
        recordCount: parsed.data.record_count,
      };
    },

    async undoBatch(jobId, limit) {
      const { data, error } = await supabase.rpc("undo_import_job", {
        p_job_id: jobId,
        p_limit: limit,
      });
      if (error || typeof data !== "number")
        throw undoError("undoBatch", error);
      return data;
    },

    async downloadFile(path) {
      const { data, error } = await supabase.storage
        .from(importJobFileBucket)
        .download(path);
      if (error || !data) throw fail("downloadFile");
      return new Uint8Array(await data.arrayBuffer());
    },
  };
}
