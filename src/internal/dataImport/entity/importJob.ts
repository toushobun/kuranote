import type { ImportExecutionDetail } from "internal/dataImport/entity/importExecution";
import type { ImportExecutionUnit } from "internal/dataImport/entity/importRow";

/** 后台导入（#1242）的来源：数据导入页或随手记导入页。 */
export const importJobSources = ["excel", "suishouji"] as const;
export type ImportJobSource = (typeof importJobSources)[number];

export const importJobStatuses = [
  "preparing",
  "running",
  "completed",
  "stopped",
] as const;
export type ImportJobStatus = (typeof importJobStatuses)[number];

/** 照片在 `photos-<chunk>.bin` 中的位置；大图与缩略图都已在浏览器压缩为 JPEG。 */
export type ImportJobPhotoRef = {
  chunk: number;
  full: [offset: number, length: number];
  height: number;
  thumbnail: [offset: number, length: number];
  width: number;
};

/** 随手记导入：转换后的行对应原文件的表名与行号。 */
export type ImportJobRowOrigin = { rowNumber: number; sheetLabel: string };

export type ImportJobSummary = {
  createdAt: string;
  createdPlaceholderCount: number;
  failureCount: number;
  fileName: string;
  finishedAt: string | null;
  holderMissingCount: number;
  id: string;
  photoDoneCount: number;
  photoTotal: number;
  source: ImportJobSource;
  status: ImportJobStatus;
  successCount: number;
  totalCount: number;
  /** 有执行者正在写入（停止后，停止前开始的那一批还会写完）。 */
  executing: boolean;
  /** 开始撤回的时间：限时内开始的撤回，过了限时也可以接着删完。 */
  undoStartedAt: string | null;
  /** 撤回完成的时间；撤回后不能再重试或撤回。 */
  undoneAt: string | null;
};

/** 「撤回这次导入」确认弹窗：会删除的记录、照片、导入完成后又改过的笔数与一起删除的关联记录。 */
export type ImportJobUndoSummary = {
  editedCount: number;
  /** 关联着这次导入的支出、一起删除的退款/报销（不是这次导入的）。 */
  linkedCount: number;
  photoCount: number;
  recordCount: number;
};

/** 进度页：失败与提示的明细（随手记已换算成原文件的表名与行号）。 */
export type ImportJobDetail = ImportExecutionDetail & {
  /** 失败明细：临时问题（已自动重试）为 true，数据本身的问题为 false。 */
  retryable?: boolean;
  sheetLabel?: string;
};

/** 「下载失败的行」：失败的执行单元与原因。 */
export type ImportJobFailedRow = {
  reason: string;
  unit: ImportExecutionUnit;
};

export type ImportJobView = ImportJobSummary & { details: ImportJobDetail[] };
