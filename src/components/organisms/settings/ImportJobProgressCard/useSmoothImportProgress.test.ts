import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { importBatchSize } from "internal/dataImport";

import {
  predictImportProgress,
  smoothImportProgressTickMilliseconds,
  useSmoothImportProgress,
} from "./useSmoothImportProgress";

describe("predictImportProgress", () => {
  it("只有一次进度时不往前推", () => {
    expect(predictImportProgress([{ at: 0, processed: 20 }], 5000, 100)).toBe(
      20,
    );
  });

  it("按最近的速度匀速前进", () => {
    // 4 秒 20 笔 = 每秒 5 笔，1 秒后应在 25。
    const samples = [
      { at: 0, processed: 0 },
      { at: 4000, processed: 20 },
    ];
    expect(predictImportProgress(samples, 5000, 100)).toBeCloseTo(25);
  });

  it("下一批迟迟不来时放慢，不超过预计的下一步", () => {
    const samples = [
      { at: 0, processed: 0 },
      { at: 4000, processed: importBatchSize },
    ];
    const later = predictImportProgress(samples, 60_000, 1000);
    expect(later).toBeLessThan(importBatchSize * 2);
    expect(later).toBeGreaterThan(importBatchSize * 1.9);
  });

  it("不超过总笔数", () => {
    const samples = [
      { at: 0, processed: 0 },
      { at: 1000, processed: 20 },
    ];
    expect(predictImportProgress(samples, 10_000, 25)).toBe(25);
  });
});

describe("useSmoothImportProgress", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function tick(milliseconds: number) {
    act(() => {
      vi.advanceTimersByTime(milliseconds);
    });
  }

  it("导入中两次刷新之间进度条往前走", () => {
    const { rerender, result } = renderHook(
      (props: { processed: number }) =>
        useSmoothImportProgress({ live: true, total: 100, ...props }),
      { initialProps: { processed: 0 } },
    );
    tick(4000);
    rerender({ processed: 20 });
    expect(result.current).toBe(20);
    tick(smoothImportProgressTickMilliseconds * 3);
    expect(result.current).toBeGreaterThan(20);
    expect(result.current).toBeLessThan(40);
  });

  it("不是导入中时直接显示真实进度", () => {
    const { rerender, result } = renderHook(
      (props: { processed: number }) =>
        useSmoothImportProgress({ live: false, total: 100, ...props }),
      { initialProps: { processed: 0 } },
    );
    tick(4000);
    rerender({ processed: 20 });
    tick(4000);
    expect(result.current).toBe(20);
  });

  it("新进度比补间位置小时不往回退", () => {
    const { rerender, result } = renderHook(
      (props: { processed: number }) =>
        useSmoothImportProgress({ live: true, total: 1000, ...props }),
      { initialProps: { processed: 0 } },
    );
    tick(1000);
    rerender({ processed: 50 });
    tick(4000);
    const before = result.current;
    expect(before).toBeGreaterThan(60);
    rerender({ processed: 60 });
    tick(smoothImportProgressTickMilliseconds);
    expect(result.current).toBeGreaterThanOrEqual(before);
  });
});
