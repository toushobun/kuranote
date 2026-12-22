import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useBackgroundTask } from "./useBackgroundTask";

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, reject, resolve };
}

describe("useBackgroundTask", () => {
  it("所有读取都完成后才结束处理中", async () => {
    const { result } = renderHook(() => useBackgroundTask());
    const first = deferred();
    const second = deferred();
    let firstRun!: Promise<void>;
    let secondRun!: Promise<void>;

    act(() => {
      firstRun = result.current[1](() => first.promise);
      secondRun = result.current[1](() => second.promise);
    });
    expect(result.current[0]).toBe(true);

    await act(async () => {
      first.resolve();
      await firstRun;
    });
    expect(result.current[0]).toBe(true);

    await act(async () => {
      second.resolve();
      await secondRun;
    });
    expect(result.current[0]).toBe(false);
  });

  it("读取失败时也结束处理中并把错误交给调用方", async () => {
    const { result } = renderHook(() => useBackgroundTask());
    const task = deferred();
    let run!: Promise<void>;

    act(() => {
      run = result.current[1](() => task.promise);
    });

    await act(async () => {
      task.reject(new Error("失败"));
      await expect(run).rejects.toThrow("失败");
    });
    expect(result.current[0]).toBe(false);
  });
});
