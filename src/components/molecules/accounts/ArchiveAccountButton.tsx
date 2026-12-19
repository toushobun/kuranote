"use client";

import type { ButtonProps } from "@mui/material/Button";
import type { ReactNode } from "react";

import { DestructiveSubmitButton } from "molecules/ui/DestructiveSubmitButton/DestructiveSubmitButton";

type ArchiveAccountButtonProps = {
  description?: ReactNode;
  disabled?: boolean;
  formId?: string;
  label?: ReactNode;
  pending: boolean;
  size?: ButtonProps["size"];
  state: { error?: string };
  sx?: ButtonProps["sx"];
  title?: ReactNode;
};

export function ArchiveAccountButton({
  description = "删除后该账户将从账户列表中隐藏，历史记录不会被删除。",
  disabled,
  formId,
  label = "删除账户",
  pending,
  size,
  state,
  sx,
  title = "删除账户？",
}: ArchiveAccountButtonProps) {
  return (
    <DestructiveSubmitButton
      confirmLabel="删除账户"
      description={description}
      disabled={disabled}
      formId={formId}
      label={label}
      pending={pending}
      size={size}
      state={state}
      sx={sx}
      title={title}
    />
  );
}
