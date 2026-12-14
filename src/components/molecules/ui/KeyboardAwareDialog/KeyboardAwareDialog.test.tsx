import DialogContent from "@mui/material/DialogContent";
import TextField from "@mui/material/TextField";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BottomSheetDialog } from "molecules/ui/BottomSheetDialog/BottomSheetDialog";
import { mockVisualViewport } from "test/visualViewport";
import { KeyboardAwareDialog } from "./KeyboardAwareDialog";

const media = vi.hoisted(() => ({ mobile: true }));
vi.mock("@mui/material/useMediaQuery", () => ({
  default: () => media.mobile,
}));

describe("KeyboardAwareDialog", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    { Component: KeyboardAwareDialog, mobile: true, sheet: false },
    { Component: BottomSheetDialog, mobile: true, sheet: true },
    { Component: BottomSheetDialog, mobile: false, sheet: false },
  ])(
    "跟随可见区域并锁定滚动：移动端 $mobile，贴底 $sheet",
    ({ Component, mobile, sheet }) => {
      media.mobile = mobile;
      const viewport = mockVisualViewport(800, 120);
      const dialog = (open: boolean) => (
        <Component
          open={open}
          slotProps={{
            root: () => ({ style: { outlineColor: "blue" } }),
            container: { style: { opacity: 1 } },
            paper: { style: { color: "red" } },
          }}
        >
          <DialogContent>
            <TextField label="名称" autoFocus />
          </DialogContent>
        </Component>
      );
      const { rerender } = render(dialog(true));
      const paper = screen.getByRole("dialog");
      const container = paper.parentElement!;
      const root = paper.closest<HTMLElement>(".MuiDialog-root")!;
      const backdrop = root.querySelector<HTMLElement>(".MuiBackdrop-root")!;
      expect(screen.getByRole("textbox", { name: "名称" })).toHaveFocus();
      expect(root.style.bottom).toBe("");
      expect(root.style.top).toBe("");
      expect(root.style.outlineColor).toBe("blue");

      act(() => {
        viewport.height = 400;
        viewport.dispatchEvent(new Event("resize"));
        viewport.setWindowScrollY(350);
      });
      expect(root.style.top).toBe("auto");
      expect(root.style.bottom).toBe("400px");
      expect(root.style.height).toBe("400px");
      expect(root.style.outlineColor).toBe("blue");
      expect(root).toHaveStyle({ position: "fixed" });
      expect(container.style.position).toBe("");
      expect(container.style.bottom).toBe("");
      expect(container.style.height).toBe("");
      expect(container.style.opacity).toBe("1");
      expect(container).toHaveStyle({ height: "100%" });
      expect(backdrop).toHaveStyle({
        position: "fixed",
        top: "0px",
        right: "0px",
        bottom: "0px",
        left: "0px",
      });
      expect(paper.style.maxHeight).toBe(sheet ? "360px" : "");
      expect(paper.style.borderImageOutset).toBe(sheet ? "0 0 400px 0" : "");
      expect(paper.style.color).toBe("red");
      expect(window.scrollY).toBe(120);

      act(() => {
        viewport.height = 800;
        viewport.dispatchEvent(new Event("resize"));
      });
      expect(root.style.top).toBe("");
      expect(root.style.bottom).toBe("");
      expect(root.style.height).toBe("");
      expect(paper.style.maxHeight).toBe("");

      act(() => {
        viewport.height = 400;
        viewport.dispatchEvent(new Event("resize"));
      });
      rerender(dialog(false));
      act(() => {
        viewport.height = 800;
        viewport.dispatchEvent(new Event("resize"));
        viewport.setWindowScrollY(350);
      });
      expect(root.style.top).toBe("auto");
      expect(root.style.bottom).toBe("400px");
      expect(root.style.height).toBe("400px");
      expect(window.scrollY).toBe(350);
    },
  );
});
