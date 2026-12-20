import type { ImportSheetKind } from "internal/dataImport/entity/importSheetKind";

export type ImportExecutionSheetKind = ImportSheetKind;

export type ImportExecutionDetail = {
  reason: string;
  rowNumbers: number[];
  sheet: ImportExecutionSheetKind;
  status: "failed" | "holderMissing";
};

/** 后台导入（#1242）按单元记录结果：与传入的执行单元一一对应。 */
export type ImportUnitResult =
  | { recordId: string | null; status: "succeeded"; warning: string | null }
  | { reason: string; status: "failed" };

export type ImportBatchResult = {
  /** 仅返回后续退款或报销引用的支出明细 ID。 */
  createdExpenseItemIds?: Record<string, string>;
  /** 本批为新建意图实际新建的待邀请成员数（复用同名待邀请成员不计入）。 */
  createdPlaceholderCount: number;
  details: ImportExecutionDetail[];
  failureCount: number;
  holderMissingCount: number;
  successCount: number;
};

export type ImportExecutionResult = {
  createdPlaceholderCount: number;
  /** 随手记的后台导入明细带原文件的表名（sheetLabel）。 */
  details: (ImportExecutionDetail & { sheetLabel?: string })[];
  failureCount: number;
  holderMissingCount: number;
  successCount: number;
};
