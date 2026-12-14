import { cleanup, render, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockVisualViewport } from "test/visualViewport";
import { useScrollTopOnPathnameChange } from "templates/protected/useScrollTopOnPathnameChange";
import { useLockDocumentScroll } from "./useLockDocumentScroll";

const pathnameState = vi.hoisted(() => ({ value: "/transactions" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathnameState.value }));

const lockedStyles = [
  ["position", "fixed"],
  ["top", "-120px"],
  ["left", "0px"],
  ["right", "0px"],
  ["width", "100%"],
] as const;

function DocumentLockLayer() {
  useLockDocumentScroll(true);
  return null;
}

function ScrollTopHarness({ locked }: { locked: boolean }) {
  useScrollTopOnPathnameChange();
  return locked ? createElement(DocumentLockLayer) : null;
}

describe("useLockDocumentScroll", () => {
  afterEach(() => {
    cleanup();
    document.body.removeAttribute("style");
    pathnameState.value = "/transactions";
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each(lockedStyles)("打开时将 body 的 %s 设置为 %s", (property, value) => {
    mockVisualViewport(800, 120);
    const { unmount } = renderHook(() => useLockDocumentScroll(true));

    expect(document.body.style.getPropertyValue(property)).toBe(value);
    unmount();
  });

  it("关闭时恢复 body 原样式和打开前的滚动位置", () => {
    const viewport = mockVisualViewport(800, 120);
    const body = document.body;
    body.style.setProperty("position", "relative", "important");
    body.style.setProperty("top", "12px");
    body.style.setProperty("left", "3px");
    body.style.setProperty("right", "4px");
    body.style.setProperty("width", "80%");
    body.style.setProperty("overflow", "auto", "important");

    const { unmount } = renderHook(() => useLockDocumentScroll(true));
    expect(body.style.position).toBe("fixed");
    expect(body.style.top).toBe("-120px");
    expect(body.style.overflow).toBe("auto");
    expect(body.style.getPropertyPriority("overflow")).toBe("important");

    unmount();

    expect(body.style.getPropertyValue("position")).toBe("relative");
    expect(body.style.getPropertyPriority("position")).toBe("important");
    expect(body.style.getPropertyValue("top")).toBe("12px");
    expect(body.style.getPropertyValue("left")).toBe("3px");
    expect(body.style.getPropertyValue("right")).toBe("4px");
    expect(body.style.getPropertyValue("width")).toBe("80%");
    expect(body.style.getPropertyValue("overflow")).toBe("auto");
    expect(body.style.getPropertyPriority("overflow")).toBe("important");
    expect(viewport.scrollTo).toHaveBeenCalledExactlyOnceWith({
      left: 0,
      top: 120,
      behavior: "instant",
    });
  });

  it("关闭状态不锁定 body", () => {
    const viewport = mockVisualViewport(800, 120);
    const { rerender } = renderHook(({ open }) => useLockDocumentScroll(open), {
      initialProps: { open: false },
    });

    expect(document.body.style.position).toBe("");
    rerender({ open: true });
    expect(document.body.style.position).toBe("fixed");
    rerender({ open: false });
    expect(document.body.style.position).toBe("");
    expect(viewport.scrollTo).toHaveBeenCalledExactlyOnceWith({
      left: 0,
      top: 120,
      behavior: "instant",
    });
  });

  it("多层全屏层共享首层位置，最后一层关闭才恢复", () => {
    const viewport = mockVisualViewport(800, 120);
    const first = renderHook(() => useLockDocumentScroll(true));

    viewport.setWindowScrollY(360, false);
    const second = renderHook(() => useLockDocumentScroll(true));
    expect(document.body.style.top).toBe("-120px");

    first.unmount();
    expect(document.body.style.position).toBe("fixed");
    expect(viewport.scrollTo).not.toHaveBeenCalled();

    second.unmount();
    expect(document.body.style.position).toBe("");
    expect(document.body.style.top).toBe("");
    expect(viewport.scrollTo).toHaveBeenCalledExactlyOnceWith({
      left: 0,
      top: 120,
      behavior: "instant",
    });
  });

  it("全屏层解除锁定后再执行页面跳转回顶", () => {
    pathnameState.value = "/transactions";
    const viewport = mockVisualViewport(800, 120);
    const { rerender } = render(
      createElement(ScrollTopHarness, { locked: true }),
    );
    expect(document.body.style.position).toBe("fixed");
    expect(document.body.style.top).toBe("-120px");

    pathnameState.value = "/dashboard";
    rerender(createElement(ScrollTopHarness, { locked: false }));

    expect(document.body.style.position).toBe("");
    expect(document.body.style.top).toBe("");
    expect(viewport.scrollTo.mock.calls).toEqual([
      [{ left: 0, top: 120, behavior: "instant" }],
      [{ left: 0, top: 0, behavior: "instant" }],
    ]);
  });
});
