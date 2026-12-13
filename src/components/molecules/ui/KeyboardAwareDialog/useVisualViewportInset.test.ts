import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockVisualViewport } from "test/visualViewport";
import { useVisualViewportInset } from "./useVisualViewportInset";

describe("useVisualViewportInset", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("跟随 resize 和 scroll 更新遮挡高度与可见高度", () => {
    const viewport = mockVisualViewport();
    const { result } = renderHook(() => useVisualViewportInset(true));
    expect(result.current).toEqual({ inset: 0, height: 800 });

    act(() => {
      viewport.height = 400;
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toEqual({ inset: 400, height: 400 });

    act(() => {
      viewport.offsetTop = 50;
      viewport.dispatchEvent(new Event("scroll"));
    });
    expect(result.current).toEqual({ inset: 350, height: 400 });

    act(() => {
      viewport.height = 800;
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toEqual({ inset: 0, height: 800 });
  });

  it("不支持 visualViewport 时返回零遮挡和未知高度", () => {
    vi.stubGlobal("visualViewport", undefined);
    const { result } = renderHook(() => useVisualViewportInset(true));
    expect(result.current).toEqual({ inset: 0, height: null });
  });

  it("只在打开时监听，关闭和卸载时移除监听", () => {
    const viewport = mockVisualViewport();
    const add = vi.spyOn(viewport, "addEventListener");
    const remove = vi.spyOn(viewport, "removeEventListener");
    const { result, rerender, unmount } = renderHook(
      ({ open }) => useVisualViewportInset(open),
      { initialProps: { open: false } },
    );
    expect(add).not.toHaveBeenCalled();
    expect(result.current).toEqual({ inset: 0, height: null });
    rerender({ open: true });
    expect(add).toHaveBeenCalledWith("resize", expect.any(Function));
    expect(add).toHaveBeenCalledWith("scroll", expect.any(Function));
    rerender({ open: false });
    expect(remove.mock.calls).toEqual(add.mock.calls);
    expect(result.current).toEqual({ inset: 0, height: null });
    rerender({ open: true });
    unmount();
    expect(remove.mock.calls).toEqual(add.mock.calls);
  });
});
