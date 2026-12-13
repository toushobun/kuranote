"use client";

import Dialog, { type DialogProps } from "@mui/material/Dialog";
import { useKeyboardAwareSheet } from "./useKeyboardAwareSheet";

export type KeyboardAwareDialogProps = DialogProps & {
  /** 贴底布局由 BottomSheetDialog 提供，避免重复抬高 Paper。 */
  bottomSheet?: boolean;
};

export function KeyboardAwareDialog({
  open,
  bottomSheet = false,
  slotProps,
  ...props
}: KeyboardAwareDialogProps) {
  const { containerStyle, sheetPaperStyle } = useKeyboardAwareSheet(
    open,
    "MuiDialog",
  );
  return (
    <Dialog
      {...props}
      open={open}
      slotProps={{
        ...slotProps,
        container: (ownerState) => {
          const container =
            typeof slotProps?.container === "function"
              ? slotProps.container(ownerState)
              : slotProps?.container;
          return containerStyle
            ? {
                ...container,
                style: { ...container?.style, ...containerStyle },
              }
            : (container ?? {});
        },
        paper: (ownerState) => {
          const paper =
            typeof slotProps?.paper === "function"
              ? slotProps.paper(ownerState)
              : slotProps?.paper;
          return bottomSheet && sheetPaperStyle
            ? { ...paper, style: { ...paper?.style, ...sheetPaperStyle } }
            : (paper ?? {});
        },
      }}
    />
  );
}
