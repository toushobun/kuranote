import {
  makeFinishedImportJobView,
  makeImportJobView,
} from "test/mocks/importJob";

import { describe, expect, it } from "vitest";

import {
  formatImportJobListTime,
  formatImportJobTime,
  getImportJobHistoryChipLabel,
  getImportJobUndoDeadline,
  getImportJobDisplayStatus,
  getImportJobProcessedCount,
  isImportJobActive,
  toImportExecutionResult,
} from "./importJobDisplay";

const base = { failureCount: 0, successCount: 2, undoneAt: null };

describe("importJobDisplay", () => {
  it.each([
    [{ ...base, failureCount: 0, status: "completed" }, "completed"],
    [{ ...base, failureCount: 1, status: "completed" }, "partial"],
    [
      { ...base, failureCount: 3, successCount: 0, status: "completed" },
      "failed",
    ],
    [{ ...base, failureCount: 1, status: "running" }, "running"],
    [{ ...base, failureCount: 0, status: "stopped" }, "stopped"],
    [
      { ...base, status: "completed", undoneAt: "2026-12-21T00:00:00Z" },
      "undone",
    ],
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

  it.each([
    ["2026-12-20T16:45:00.000Z", "今天 01:45"],
    ["2026-12-20T12:50:00.000Z", "昨天 21:50"],
    ["2026-12-18T01:12:00.000Z", "12月18日 10:12"],
  ])("导入记录的开始时间 %s 显示为 %s", (value, expected) => {
    expect(
      formatImportJobListTime(value, new Date("2026-12-21T03:00:00.000Z")),
    ).toBe(expected);
  });

  it.each([
    [{ status: "running" }, "导入中 63/122"],
    [
      { status: "completed", failureCount: 0, successCount: 122 },
      "全部成功 · 122 笔",
    ],
    [{ status: "completed" }, "部分失败 · 2 笔"],
    [{ status: "completed", successCount: 0 }, "没有导入"],
    [{ status: "stopped" }, "已停止 · 63/122"],
    [{ status: "completed", undoneAt: "2026-12-21T00:00:00Z" }, "已撤回"],
  ] as const)("导入记录的状态 %j 显示为 %s", (overrides, expected) => {
    expect(getImportJobHistoryChipLabel(makeImportJobView(overrides))).toBe(
      expected,
    );
  });

  it("撤回截止时间：导入结束后 30 分钟；已开始撤回时不限；未结束、没导入或已撤回时为 null", () => {
    const finished = makeFinishedImportJobView({
      finishedAt: "2026-12-20T16:52:00.000Z",
    });
    expect(getImportJobUndoDeadline(finished)).toBe(
      Date.parse("2026-12-20T17:22:00.000Z"),
    );
    expect(
      getImportJobUndoDeadline({
        ...finished,
        undoStartedAt: "2026-12-20T17:20:00.000Z",
      }),
    ).toBe(Number.POSITIVE_INFINITY);
    expect(getImportJobUndoDeadline(makeImportJobView())).toBeNull();
    expect(
      getImportJobUndoDeadline({ ...finished, successCount: 0 }),
    ).toBeNull();
    expect(
      getImportJobUndoDeadline({
        ...finished,
        undoneAt: "2026-12-20T17:00:00.000Z",
      }),
    ).toBeNull();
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
        executing: false,
        undoStartedAt: null,
        undoneAt: null,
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
