import type { ImportJobView } from "internal/dataImport";

/** 后台导入（#1242）的任务：默认「导入中」63 / 122 笔。 */
export function makeImportJobView(
  overrides: Partial<ImportJobView> = {},
): ImportJobView {
  return {
    createdAt: "2026-12-20T16:45:00.000Z",
    createdPlaceholderCount: 0,
    details: [],
    failureCount: 2,
    fileName: "随手记_2026.xlsx",
    finishedAt: null,
    holderMissingCount: 0,
    id: "00000000-0000-4000-8000-000000000071",
    photoDoneCount: 18,
    photoTotal: 40,
    source: "suishouji",
    status: "running",
    successCount: 61,
    totalCount: 122,
    executing: false,
    undoStartedAt: null,
    undoneAt: null,
    ...overrides,
  };
}

/** 「部分失败」结束的任务，失败明细按原文件行号。 */
export function makeFinishedImportJobView(
  overrides: Partial<ImportJobView> = {},
) {
  return makeImportJobView({
    details: [
      {
        reason: "找不到分类「宠物›猫粮」。",
        retryable: false,
        rowNumbers: [12],
        sheet: "incomeExpense",
        sheetLabel: "支出",
        status: "failed",
      },
      {
        reason: "找不到分类「宠物›猫粮」。",
        retryable: false,
        rowNumbers: [48],
        sheet: "incomeExpense",
        sheetLabel: "支出",
        status: "failed",
      },
      {
        reason: "该条记录的小票照片上传失败，未创建记录。",
        retryable: true,
        rowNumbers: [77],
        sheet: "incomeExpense",
        sheetLabel: "支出",
        status: "failed",
      },
    ],
    failureCount: 3,
    finishedAt: "2026-12-20T16:52:00.000Z",
    photoDoneCount: 40,
    status: "completed",
    successCount: 119,
    ...overrides,
  });
}
