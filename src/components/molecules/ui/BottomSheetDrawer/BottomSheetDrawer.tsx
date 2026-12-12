"use client";

import Drawer, { type DrawerProps } from "@mui/material/Drawer";
import { styled, useTheme } from "@mui/material/styles";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from "react";
import { useLockWindowScroll } from "./useLockWindowScroll";
import { useVisualViewportInset } from "./useVisualViewportInset";
import { useBottomSheetDrag } from "./useBottomSheetDrag";

const DragDrawer = styled(Drawer)({
  "& > .MuiDrawer-paper, & > .MuiDrawer-paper *": {
    overscrollBehaviorY: "contain",
  },
  "& > .MuiDrawer-paper [data-bottom-sheet-drag-header]": {
    touchAction: "none",
  },
});

export function BottomSheetDrawer({
  ref,
  open = false,
  onClose,
  slotProps,
  ...props
}: Omit<DrawerProps, "anchor" | "onClose"> & {
  ref?: Ref<HTMLDivElement>;
  onClose: () => void;
}) {
  const theme = useTheme();
  const drawerRoot = useRef<HTMLDivElement | null>(null);
  const dragRef = useBottomSheetDrag(open, onClose);
  const viewport = useVisualViewportInset(open);
  useLockWindowScroll(open);
  const [lastOpenViewport, setLastOpenViewport] = useState(viewport);
  if (open && viewport !== lastOpenViewport) {
    setLastOpenViewport(viewport);
  }
  // 退出动画期间保留关闭前的布局，避免先掉回屏幕底部再退出。
  const { inset, height } = open ? viewport : lastOpenViewport;
  const keyboardStyle: CSSProperties | undefined =
    inset > 0 && height !== null
      ? ({
          bottom: inset,
          maxHeight: height * 0.9,
          "--bottom-sheet-safe-area-bottom": "0px",
          // 只在底边外绘制补色，不占布局、不被 paper 的 overflow 裁切。
          borderImageSource:
            "linear-gradient(var(--bottom-sheet-keyboard-color), var(--bottom-sheet-keyboard-color))",
          borderImageSlice: "0 0 100% 0",
          borderImageWidth: `0 0 ${inset}px 0`,
          borderImageOutset: `0 0 ${inset}px 0`,
          borderImageRepeat: "stretch",
        } as CSSProperties)
      : undefined;
  // 浮层的实际底色可能与主题的普通 Paper 不同，也可能被调用方覆盖。
  useLayoutEffect(() => {
    const paper = drawerRoot.current?.querySelector<HTMLElement>(
      ":scope > .MuiDrawer-paper",
    );
    if (!paper) return;
    if (!keyboardStyle) {
      paper.style.removeProperty("--bottom-sheet-keyboard-color");
      return;
    }
    paper.style.setProperty(
      "--bottom-sheet-keyboard-color",
      window.getComputedStyle(paper).backgroundColor ||
        theme.palette.background.paper,
    );
  });

  const rootRef = useCallback(
    (node: HTMLDivElement | null) => {
      drawerRoot.current = node;
      dragRef(node);
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [dragRef, ref],
  );
  return (
    <DragDrawer
      {...props}
      anchor="bottom"
      open={open}
      onClose={onClose}
      ref={rootRef}
      slotProps={{
        ...slotProps,
        paper: (ownerState) => {
          const paper =
            typeof slotProps?.paper === "function"
              ? slotProps.paper(ownerState)
              : slotProps?.paper;
          // 只调整键盘相关布局与补色，避免覆盖拖动与 Slide 动画的 transform。
          return keyboardStyle
            ? { ...paper, style: { ...paper?.style, ...keyboardStyle } }
            : (paper ?? {});
        },
      }}
    />
  );
}
