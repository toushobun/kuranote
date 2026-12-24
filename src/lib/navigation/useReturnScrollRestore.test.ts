import { fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useReturnScrollRestore } from "./useReturnScrollRestore";

describe("useReturnScrollRestore", () => {
  let scrollY = 0;

  beforeEach(() => {
    scrollY = 0;
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 0;
    });
    vi.spyOn(globalThis, "scrollY", "get").mockImplementation(() => scrollY);
    globalThis.scrollTo = vi.fn() as typeof globalThis.scrollTo;
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("滚动时记下位置，再进入同一网址时恢复（每次进入都恢复）", () => {
    const { unmount } = renderHook(() =>
      useReturnScrollRestore("/statistics?month=2026-12"),
    );
    scrollY = 640;
    fireEvent.scroll(window);
    unmount();

    renderHook(() => useReturnScrollRestore("/statistics?month=2026-12"));
    expect(globalThis.scrollTo).toHaveBeenCalledWith({ top: 640 });
  });

  it("离开时另记返回网址的位置；网址不同时不恢复", () => {
    scrollY = 820;
    const { result } = renderHook(() =>
      useReturnScrollRestore("/statistics?month=2026-12"),
    );
    result.current("/statistics?month=2026-12&ranking=merchant");

    renderHook(() =>
      useReturnScrollRestore("/statistics?month=2026-12&ranking=merchant"),
    );
    expect(globalThis.scrollTo).toHaveBeenCalledWith({ top: 820 });

    vi.mocked(globalThis.scrollTo).mockClear();
    renderHook(() => useReturnScrollRestore("/statistics?month=2026-11"));
    expect(globalThis.scrollTo).not.toHaveBeenCalled();
  });

  it("切换内容后滚动记在新的网址下", () => {
    const { rerender } = renderHook(
      ({ viewKey }) =>
        useReturnScrollRestore("/statistics?month=2026-12", viewKey),
      { initialProps: { viewKey: "/statistics?month=2026-12" } },
    );
    rerender({ viewKey: "/statistics?flow=income&month=2026-12" });
    scrollY = 300;
    fireEvent.scroll(window);

    expect(
      sessionStorage.getItem(
        "kuranote:return-scroll:/statistics?flow=income&month=2026-12",
      ),
    ).toBe("300");
    expect(
      sessionStorage.getItem(
        "kuranote:return-scroll:/statistics?month=2026-12",
      ),
    ).toBeNull();
  });
});
