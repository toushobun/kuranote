import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockVisualViewport } from "test/visualViewport";
import { useLockWindowScroll } from "./useLockWindowScroll";

describe("useLockWindowScroll", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("打开期间锁定 window 滚动，关闭时恢复且卸载后移除监听", () => {
    const viewport = mockVisualViewport(800, 120);
    const addWindowListener = vi.spyOn(window, "addEventListener");
    const removeWindowListener = vi.spyOn(window, "removeEventListener");
    const addViewportListener = vi.spyOn(viewport, "addEventListener");
    const removeViewportListener = vi.spyOn(viewport, "removeEventListener");
    const { rerender, unmount } = renderHook(
      ({ open }) => useLockWindowScroll(open),
      { initialProps: { open: false } },
    );

    expect(addWindowListener).not.toHaveBeenCalled();
    expect(addViewportListener).not.toHaveBeenCalled();

    rerender({ open: true });
    const windowScrollListener = addWindowListener.mock.calls.find(
      ([type]) => type === "scroll",
    )?.[1];
    const viewportResizeListener = addViewportListener.mock.calls.find(
      ([type]) => type === "resize",
    )?.[1];
    if (!windowScrollListener || !viewportResizeListener) {
      throw new Error("未注册预期的滚动监听");
    }

    act(() => viewport.setWindowScrollY(360));
    expect(window.scrollY).toBe(120);
    expect(viewport.scrollTo).toHaveBeenCalledWith({
      left: 0,
      top: 120,
      behavior: "instant",
    });

    viewport.setWindowScrollY(480, false);
    viewport.offsetTop = 35;
    act(() => viewport.dispatchEvent(new Event("resize")));
    expect(window.scrollY).toBe(120);
    expect(viewport.offsetTop).toBe(35);

    viewport.setWindowScrollY(250, false);
    rerender({ open: false });
    expect(window.scrollY).toBe(120);
    expect(removeWindowListener).toHaveBeenCalledWith(
      "scroll",
      windowScrollListener,
    );
    expect(removeViewportListener).toHaveBeenCalledWith(
      "resize",
      viewportResizeListener,
    );

    const scrollCallsAfterClose = viewport.scrollTo.mock.calls.length;
    act(() => viewport.setWindowScrollY(520));
    expect(window.scrollY).toBe(520);
    expect(viewport.scrollTo).toHaveBeenCalledTimes(scrollCallsAfterClose);

    rerender({ open: true });
    const windowScrollListeners = addWindowListener.mock.calls.filter(
      ([type]) => type === "scroll",
    );
    const viewportResizeListeners = addViewportListener.mock.calls.filter(
      ([type]) => type === "resize",
    );
    const latestWindowScrollListener =
      windowScrollListeners[windowScrollListeners.length - 1]?.[1];
    const latestViewportResizeListener =
      viewportResizeListeners[viewportResizeListeners.length - 1]?.[1];
    unmount();

    expect(removeWindowListener).toHaveBeenCalledWith(
      "scroll",
      latestWindowScrollListener,
    );
    expect(removeViewportListener).toHaveBeenCalledWith(
      "resize",
      latestViewportResizeListener,
    );
  });

  it("多层抽屉共享首层位置，最后一层关闭才恢复", () => {
    const style = document.documentElement.style;
    style.setProperty("overscroll-behavior", "contain", "important");
    const viewport = mockVisualViewport(800, 120);
    const first = renderHook(() => useLockWindowScroll(true));

    // 模拟原生滚动事件尚未派发时打开下一层抽屉。
    viewport.setWindowScrollY(360, false);
    const second = renderHook(() => useLockWindowScroll(true));
    expect(window.scrollY).toBe(120);
    expect(style.getPropertyValue("overscroll-behavior")).toBe("contain");
    expect(style.getPropertyPriority("overscroll-behavior")).toBe(
      "important",
    );

    first.unmount();
    expect(style.getPropertyValue("overscroll-behavior")).toBe("contain");
    act(() => viewport.setWindowScrollY(480));
    expect(window.scrollY).toBe(120);

    second.unmount();
    expect(style.getPropertyValue("overscroll-behavior")).toBe("contain");
    expect(style.getPropertyPriority("overscroll-behavior")).toBe(
      "important",
    );
    style.removeProperty("overscroll-behavior");
    act(() => viewport.setWindowScrollY(520));
    expect(window.scrollY).toBe(520);
  });
});
