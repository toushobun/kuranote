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
      expect(screen.getByRole("textbox", { name: "名称" })).toHaveFocus();
      expect(container.style.bottom).toBe("");

      act(() => {
        viewport.height = 400;
        viewport.dispatchEvent(new Event("resize"));
        viewport.setWindowScrollY(350);
      });
      expect(container.style.bottom).toBe("400px");
      expect(container.style.height).toBe("400px");
      expect(paper.style.maxHeight).toBe(sheet ? "360px" : "");
      expect(paper.style.borderImageOutset).toBe(sheet ? "0 0 400px 0" : "");
      expect(paper.style.color).toBe("red");
      expect(window.scrollY).toBe(120);

      act(() => {
        viewport.height = 800;
        viewport.dispatchEvent(new Event("resize"));
      });
      expect(container.style.bottom).toBe("");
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
      expect(container.style.bottom).toBe("400px");
      expect(window.scrollY).toBe(350);
    },
  );
});
