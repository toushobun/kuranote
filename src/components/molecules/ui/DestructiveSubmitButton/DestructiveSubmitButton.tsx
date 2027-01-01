"use client";

import Button, { type ButtonProps } from "@mui/material/Button";
import { useRef, type ReactNode } from "react";

import { DeleteConfirmationDialog } from "molecules/ui/OperationFeedbackDialogs";
import { useActionConfirmDialog } from "molecules/ui/useActionConfirmDialog/useActionConfirmDialog";

type DestructiveSubmitButtonProps = {
  confirmLabel?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  formId?: string;
  fullWidth?: boolean;
  label: ReactNode;
  /** 所在表单 Action 的处理中状态与结果，确认弹窗据此显示处理中与失败。 */
  pending: boolean;
  pendingLabel?: string;
  size?: ButtonProps["size"];
  startIcon?: ReactNode;
  state: { error?: string };
  sx?: ButtonProps["sx"];
  title: ReactNode;
};

/** 破坏性提交按钮：先确认，确认后在弹窗内等待所在表单的提交结果。 */
export function DestructiveSubmitButton({
  confirmLabel,
  description,
  disabled = false,
  formId,
  fullWidth = false,
  label,
  pending,
  pendingLabel,
  size,
  startIcon,
  state,
  sx,
  title,
}: DestructiveSubmitButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const confirmation = useActionConfirmDialog({
    pending,
    state,
    submit: () => buttonRef.current?.form?.requestSubmit(),
  });

  return (
    <>
      <Button
        color="error"
        disabled={disabled}
        form={formId}
        fullWidth={fullWidth}
        onClick={confirmation.show}
        ref={buttonRef}
        size={size}
        startIcon={startIcon}
        sx={sx}
        type="button"
        variant="outlined"
      >
        {label}
      </Button>
      <DeleteConfirmationDialog
        {...confirmation.dialogProps}
        confirmLabel={confirmLabel ?? label}
        description={description}
        pendingLabel={pendingLabel}
        title={title}
      />
    </>
  );
}
