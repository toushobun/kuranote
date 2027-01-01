"use client";

import Button from "@mui/material/Button";
import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import type { PickerDrawerSettings } from "molecules/transactions/PickerDrawerHeader/PickerDrawerHeader";
import { pickerDrawerDoneButtonSx } from "molecules/transactions/PickerDrawerHeader/pickerDrawerStyles";
import { type ReactNode } from "react";

import { translate } from "i18n/translate";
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
      closeLabel={translate("transaction.bottomEditorDrawer.close", { title })}
      height={height}
      pickerSettings={pickerSettings}
      footer={
        pickerSettings ? (
          <PrimaryActionButton
            fullWidth
            onClick={onClose}
            sx={pickerDrawerDoneButtonSx}
          >
            {translate("transaction.bottomEditorDrawer.done")}
          </PrimaryActionButton>
        ) : (
          <Button variant="contained" fullWidth onClick={onClose}>
            {translate("transaction.bottomEditorDrawer.done")}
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
