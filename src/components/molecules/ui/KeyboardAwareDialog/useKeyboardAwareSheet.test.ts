import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockVisualViewport } from "test/visualViewport";
import { useKeyboardAwareSheet } from "./useKeyboardAwareSheet";

describe("useKeyboardAwareSheet", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each(["MuiDrawer", "MuiDialog"] as const)(
    "%s 跟随视口变化并保留关闭前布局",
    (component) => {
      const viewport = mockVisualViewport();
      const { result, rerender } = renderHook(
        ({ open }) => useKeyboardAwareSheet(open, component),
        { initialProps: { open: true } },
      );
      expect(result.current.drawerPaperStyle).toBeUndefined();

      act(() => {
        viewport.height = 400;
        viewport.dispatchEvent(new Event("resize"));
      });
      expect(result.current.drawerPaperStyle).toMatchObject({
        bottom: 400,
        maxHeight: 360,
        borderImageOutset: "0 0 400px 0",
      });
      expect(result.current.sheetPaperStyle).toMatchObject({
        maxHeight: 360,
        "--bottom-sheet-safe-area-bottom": "0px",
      });
      expect(result.current.containerStyle).toMatchObject({
        bottom: 400,
        height: 400,
      });

      act(() => {
        viewport.offsetTop = 50;
        viewport.dispatchEvent(new Event("scroll"));
      });
      expect(result.current.containerStyle?.bottom).toBe(350);
      const closingStyle = result.current;
      rerender({ open: false });
      act(() => {
        viewport.height = 800;
        viewport.offsetTop = 0;
        viewport.dispatchEvent(new Event("resize"));
      });
      expect(result.current).toEqual(closingStyle);
      rerender({ open: true });
      expect(result.current).toEqual({});
    },
  );
});
