"use client";

import Drawer, { type DrawerProps } from "@mui/material/Drawer";
import { styled } from "@mui/material/styles";
import { useCallback, useState, type CSSProperties, type Ref } from "react";
import { useLockWindowScroll } from "./useLockWindowScroll";
import { useVisualViewportInset } from "./useVisualViewportInset";
import { useBottomSheetDrag } from "./useBottomSheetDrag";

const DragDrawer = styled(Drawer)({
  "& > .MuiDrawer-paper": {
    "&::after": {
      content: '""',
      position: "absolute",
      top: "100%",
      left: 0,
      right: 0,
      height: "var(--bottom-sheet-keyboard-inset, 0px)",
      background: "inherit",
      pointerEvents: "none",
    },
  },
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
          "--bottom-sheet-keyboard-inset": `${inset}px`,
        } as CSSProperties)
      : undefined;
  const rootRef = useCallback(
    (node: HTMLDivElement | null) => {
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
          // 只调整底边和高度，避免覆盖拖动与 Slide 动画的 transform。
          return keyboardStyle
            ? { ...paper, style: { ...paper?.style, ...keyboardStyle } }
            : (paper ?? {});
        },
      }}
    />
  );
}
