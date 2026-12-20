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
  | {
      reason: string;
      /** 网络、数据库等临时问题，重新执行可能成功（#1242 自动重试）。 */
      retryable: boolean;
      status: "failed";
    };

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
  /**
   * 后台导入（#1242）的明细：随手记带原文件的表名（sheetLabel）；
   * 失败明细区分临时问题（retryable）与数据本身的问题。
   */
  details: (ImportExecutionDetail & {
    retryable?: boolean;
    sheetLabel?: string;
  })[];
  failureCount: number;
  holderMissingCount: number;
  successCount: number;
};
