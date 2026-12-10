"use client";

import Button from "@mui/material/Button";
import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import type { PickerDrawerSettings } from "molecules/transactions/PickerDrawerHeader/PickerDrawerHeader";
import { pickerDrawerDoneButtonSx } from "molecules/transactions/PickerDrawerHeader/pickerDrawerStyles";
import { type ReactNode } from "react";

import { transactionBottomEditorDrawerMessages as m } from "config/transactionMessages";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { amountKeypadZIndex } from "theme/zIndex";

export function TransactionBottomEditorDrawer({
  open,
  suspended = false,
  title,
  onClose,
  children,
  height,
  pickerSettings,
}: {
  open: boolean;
  /** 上层新增弹层打开时隐藏抽屉但保留选择组件，关闭后恢复。 */
  suspended?: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  height?: string;
  pickerSettings?: PickerDrawerSettings;
}) {
  return (
    <BottomEditorDrawer
      closeLabel={m.close(title)}
      height={height}
      pickerSettings={pickerSettings}
      footer={
        pickerSettings ? (
          <PrimaryActionButton
            fullWidth
            onClick={onClose}
            sx={pickerDrawerDoneButtonSx}
          >
            {m.done}
          </PrimaryActionButton>
        ) : (
          <Button variant="contained" fullWidth onClick={onClose}>
            {m.done}
          </Button>
        )
      }
      onClose={onClose}
      open={open}
      suspended={suspended}
      title={title}
      zIndex={amountKeypadZIndex}
    >
      {children}
    </BottomEditorDrawer>
  );
}
