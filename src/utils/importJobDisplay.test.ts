import { describe, expect, it } from "vitest";

import {
  formatImportJobTime,
  getImportJobDisplayStatus,
  getImportJobProcessedCount,
  isImportJobActive,
  toImportExecutionResult,
} from "./importJobDisplay";

describe("importJobDisplay", () => {
  it.each([
    [{ failureCount: 0, status: "completed", successCount: 3 }, "completed"],
    [{ failureCount: 1, status: "completed", successCount: 2 }, "partial"],
    [{ failureCount: 3, status: "completed", successCount: 0 }, "failed"],
    [{ failureCount: 1, status: "running", successCount: 2 }, "running"],
    [{ failureCount: 0, status: "stopped", successCount: 2 }, "stopped"],
  ] as const)("%j 显示为 %s", (job, expected) => {
    expect(getImportJobDisplayStatus(job)).toBe(expected);
  });

  it("准备中和导入中算进行中", () => {
    expect(isImportJobActive({ status: "preparing" })).toBe(true);
    expect(isImportJobActive({ status: "running" })).toBe(true);
    expect(isImportJobActive({ status: "stopped" })).toBe(false);
  });

  it("已处理笔数 = 成功 + 失败", () => {
    expect(
      getImportJobProcessedCount({ failureCount: 2, successCount: 61 }),
    ).toBe(63);
  });

  it("开始时间按日本时间显示到分钟", () => {
    expect(formatImportJobTime("2026-12-20T16:45:00.000Z")).toBe(
      "12月21日 01:45",
    );
  });

  it("换成导入结果卡片的数据", () => {
    expect(
      toImportExecutionResult({
        createdAt: "2026-12-20T16:45:00.000Z",
        createdPlaceholderCount: 1,
        details: [],
        failureCount: 2,
        fileName: "a.xlsx",
        finishedAt: null,
        holderMissingCount: 3,
        id: "job",
        photoDoneCount: 0,
        photoTotal: 0,
        source: "excel",
        status: "completed",
        successCount: 4,
        totalCount: 6,
      }),
    ).toEqual({
      createdPlaceholderCount: 1,
      details: [],
      failureCount: 2,
      holderMissingCount: 3,
      successCount: 4,
    });
  });
});
