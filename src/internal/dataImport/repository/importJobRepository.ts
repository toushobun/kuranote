import { z } from "zod";

import {
  importJobSources,
  importJobStatuses,
  type ImportJobPhotoRef,
  type ImportJobRowOrigin,
  type ImportJobSource,
  type ImportJobStatus,
  type ImportJobSummary,
} from "internal/dataImport/entity/importJob";
import type { ImportExecutionUnit } from "internal/dataImport/entity/importRow";
import { importJobMessages } from "internal/dataImport/errors";
import {
  importHolderMappingSchema,
  importJobFileBucket,
  type ImportHolderMapping,
} from "internal/dataImport/schema";
import { ConflictError } from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";

const jobColumns =
  "id,ledger_id,created_by,source,file_name,status,holder_mapping,expense_item_ids,time_zone_offset_minutes,photo_chunk_count,photo_total,photo_done_count,total_count,success_count,failure_count,holder_missing_count,created_placeholder_count,lease_until,created_at,finished_at";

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
});

export type ImportJobRecord = ImportJobSummary & {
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
  photoFailed: boolean;
  photos: ImportJobPhotoRef[];
  rowOrigins: ImportJobRowOrigin[] | null;
  seq: number;
  unit: ImportExecutionUnit;
};

export type ImportJobUnitResult = {
  reason: string | null;
  seq: number;
  status: "failed" | "succeeded";
  transactionRecordId: string | null;
  warning: string | null;
};

/** 进度页用：失败或带提示的单元，只取行号等少量字段。 */
export type ImportJobIssueUnit = {
  kind: ImportExecutionUnit["kind"];
  reason: string | null;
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
    units: Omit<ImportJobUnitRecord, "seq">[],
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
  downloadFile(path: string): Promise<Uint8Array>;
}

const issueUnitRowSchema = z.object({
  kind: z.enum(["incomeExpense", "transfer", "balanceAdjustment"]),
  group_rows: z.array(z.number().int()).nullable(),
  reason: z.string().nullable(),
  row_number: z.number().int().nullable(),
  row_origins: z
    .array(z.object({ rowNumber: z.number().int(), sheetLabel: z.string() }))
    .nullable(),
  status: z.enum(["pending", "succeeded", "failed"]),
  warning: z.string().nullable(),
});

const unitRowSchema = z.object({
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

  function parseJob(data: unknown, operation: string) {
    const parsed = jobRowSchema.safeParse(data);
    if (!parsed.success) throw fail(operation);
    return toJobRecord(parsed.data);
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
        .select("seq,unit,photos,photo_failed,row_origins")
        .eq("job_id", jobId)
        .eq("status", "pending")
        .order("seq")
        .limit(limit);
      if (error) throw fail("listPendingUnits");
      const parsed = z.array(unitRowSchema).safeParse(data ?? []);
      if (!parsed.success) throw fail("listPendingUnits");
      return parsed.data.map((row) => ({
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
            attempts: 1,
            reason: result.reason,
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
      const { data, error } = await supabase
        .from("import_job_unit")
        .select(
          "kind:unit->>kind,group_rows:unit->group->rowNumbers,row_number:unit->row->rowNumber,reason,warning,status,row_origins",
        )
        .eq("job_id", jobId)
        .or("status.eq.failed,warning.not.is.null")
        .order("seq");
      if (error) throw fail("listIssueUnits");
      const parsed = z.array(issueUnitRowSchema).safeParse(data ?? []);
      if (!parsed.success) throw fail("listIssueUnits");
      return parsed.data.map((row) => ({
        kind: row.kind,
        reason: row.reason,
        rowNumbers:
          row.group_rows ?? (row.row_number === null ? [] : [row.row_number]),
        rowOrigins: row.row_origins,
        status: row.status,
        warning: row.warning,
      }));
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
