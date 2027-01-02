import { translate } from "i18n/translate";
import { serverFallbackTimeZone } from "config/dateTime";
import {
  importJobUndoWindowMinutes,
  type ImportExecutionResult,
  type ImportJobSummary,
  type ImportJobView,
} from "internal/dataImport";

export type ImportJobDisplayStatus =
  | "completed"
  | "failed"
  | "partial"
  | "preparing"
  | "running"
  | "stopped"
  | "undone";

/** 已结束的导入按结果区分「全部成功 / 部分失败 / 没有导入」；撤回后显示「已撤回」。 */
export function getImportJobDisplayStatus(
  job: Pick<
    ImportJobSummary,
    "failureCount" | "status" | "successCount" | "undoneAt"
  >,
): ImportJobDisplayStatus {
  if (job.undoneAt) return "undone";
  if (job.status !== "completed") return job.status;
  if (job.failureCount === 0) return "completed";
  return job.successCount === 0 ? "failed" : "partial";
}

/**
 * 撤回只在导入结束后限时内可用；限时内开始的撤回可以接着删完。
 * 返回还能撤回的截止时间（毫秒），不能撤回时为 null。
 */
export function getImportJobUndoDeadline(
  job: Pick<
    ImportJobSummary,
    "finishedAt" | "status" | "successCount" | "undoStartedAt" | "undoneAt"
  >,
): number | null {
  const finished = job.status === "completed" || job.status === "stopped";
  if (!finished || job.successCount === 0 || job.undoneAt) return null;
  if (job.undoStartedAt) return Number.POSITIVE_INFINITY;
  if (!job.finishedAt) return null;
  return Date.parse(job.finishedAt) + importJobUndoWindowMinutes * 60 * 1000;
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

function getTimeParts(value: Date) {
  return Object.fromEntries(
    timeFormat.formatToParts(value).map((part) => [part.type, part.value]),
  );
}

/** 例：12月21日 01:45。 */
export function formatImportJobTime(value: string) {
  const parts = getTimeParts(new Date(value));
  return translate("dateTime.monthDayTime", {
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    month: parts.month,
  });
}

/** 导入记录：今天、昨天只写时刻，例：今天 01:45、昨天 21:50、12月18日 10:12。 */
export function formatImportJobListTime(value: string, now = new Date()) {
  const parts = getTimeParts(new Date(value));
  const sameDay = (other: Date) => {
    const otherParts = getTimeParts(other);
    return otherParts.month === parts.month && otherParts.day === parts.day;
  };
  const time = `${parts.hour}:${parts.minute}`;
  if (sameDay(now))
    return `${translate("dataImportExport.importJobHistory.today")} ${time}`;
  if (sameDay(new Date(now.getTime() - 24 * 60 * 60 * 1000)))
    return `${translate("dataImportExport.importJobHistory.yesterday")} ${time}`;
  return formatImportJobTime(value);
}

/** 导入记录每一行的状态标签。 */
export function getImportJobHistoryChipLabel(job: ImportJobSummary) {
  const status = getImportJobDisplayStatus(job);
  const processed = getImportJobProcessedCount(job);
  switch (status) {
    case "completed":
      return translate("dataImportExport.importJobHistory.chip.completed", {
        success: String(job.successCount),
      });
    case "partial":
      return translate("dataImportExport.importJobHistory.chip.partial", {
        failed: String(job.failureCount),
      });
    case "running":
      return translate("dataImportExport.importJobHistory.chip.running", {
        done: String(processed),
        total: String(job.totalCount),
      });
    case "stopped":
      return translate("dataImportExport.importJobHistory.chip.stopped", {
        done: String(processed),
        total: String(job.totalCount),
      });
    default:
      return translate(`dataImportExport.importJobHistory.chip.${status}`);
  }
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
