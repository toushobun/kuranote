"use client";

import Drawer, { type DrawerProps } from "@mui/material/Drawer";
import { styled } from "@mui/material/styles";
import { useCallback, type Ref } from "react";
import { useKeyboardAwareSheet } from "molecules/ui/KeyboardAwareDialog/useKeyboardAwareSheet";
import { appZIndex } from "theme/zIndex";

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
  sx,
  ...props
}: Omit<DrawerProps, "anchor" | "onClose"> & {
  ref?: Ref<HTMLDivElement>;
  onClose: () => void;
}) {
  const dragRef = useBottomSheetDrag(open, onClose);
  const { drawerPaperStyle: keyboardStyle } = useKeyboardAwareSheet(
    open,
    "MuiDrawer",
  );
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
      // 默认显示在固定的底部导航栏之上（MUI Drawer 默认层级比导航栏低，会被挡住底部按钮）。
      sx={[
        { zIndex: appZIndex.bottomSheet },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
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
