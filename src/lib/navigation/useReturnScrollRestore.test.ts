import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useReturnScrollRestore } from "./useReturnScrollRestore";

describe("useReturnScrollRestore", () => {
  beforeEach(() => {
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 0;
    });
    globalThis.scrollTo = vi.fn() as typeof globalThis.scrollTo;
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("离开时按返回网址记下位置，回到该网址时恢复一次后清除", () => {
    vi.spyOn(globalThis, "scrollY", "get").mockReturnValue(640);
    const { result, unmount } = renderHook(() =>
      useReturnScrollRestore("/statistics?month=2026-12"),
    );
    result.current("/statistics?month=2026-12&ranking=merchant");
    unmount();

    renderHook(() =>
      useReturnScrollRestore("/statistics?month=2026-12&ranking=merchant"),
    );
    expect(globalThis.scrollTo).toHaveBeenCalledWith({ top: 640 });

    vi.mocked(globalThis.scrollTo).mockClear();
    renderHook(() =>
      useReturnScrollRestore("/statistics?month=2026-12&ranking=merchant"),
    );
    expect(globalThis.scrollTo).not.toHaveBeenCalled();
  });

  it("网址不同时不恢复", () => {
    vi.spyOn(globalThis, "scrollY", "get").mockReturnValue(640);
    const { result } = renderHook(() =>
      useReturnScrollRestore("/statistics?month=2026-12"),
    );
    result.current("/statistics?month=2026-12&ranking=merchant");

    renderHook(() => useReturnScrollRestore("/statistics?month=2026-11"));
    expect(globalThis.scrollTo).not.toHaveBeenCalled();
  });
});
