import { serverFallbackTimeZone } from "config/dateTime";
import type {
  ImportExecutionResult,
  ImportJobSummary,
  ImportJobView,
} from "internal/dataImport";

export type ImportJobDisplayStatus =
  | "completed"
  | "failed"
  | "partial"
  | "preparing"
  | "running"
  | "stopped";

/** 已结束的导入按结果区分「全部成功 / 部分失败 / 没有导入」。 */
export function getImportJobDisplayStatus(
  job: Pick<ImportJobSummary, "failureCount" | "status" | "successCount">,
): ImportJobDisplayStatus {
  if (job.status !== "completed") return job.status;
  if (job.failureCount === 0) return "completed";
  return job.successCount === 0 ? "failed" : "partial";
}

export function isImportJobActive(job: Pick<ImportJobSummary, "status">) {
  return job.status === "running" || job.status === "preparing";
}

export function getImportJobProcessedCount(
  job: Pick<ImportJobSummary, "failureCount" | "successCount">,
) {
  return job.successCount + job.failureCount;
}

const timeFormat = new Intl.DateTimeFormat("zh-CN", {
  day: "numeric",
  hour: "2-digit",
  hour12: false,
  minute: "2-digit",
  month: "numeric",
  timeZone: serverFallbackTimeZone,
});

/** 例：12月21日 01:45。 */
export function formatImportJobTime(value: string) {
  const parts = Object.fromEntries(
    timeFormat
      .formatToParts(new Date(value))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.month}月${parts.day}日 ${parts.hour}:${parts.minute}`;
}

/** 进度页复用导入结果卡片：把任务的计数与明细换成导入结果。 */
export function toImportExecutionResult(
  job: ImportJobView,
): ImportExecutionResult {
  return {
    createdPlaceholderCount: job.createdPlaceholderCount,
    details: job.details,
    failureCount: job.failureCount,
    holderMissingCount: job.holderMissingCount,
    successCount: job.successCount,
  };
}
