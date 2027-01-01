"use client";

import type { ButtonProps } from "@mui/material/Button";
import type { ReactNode } from "react";

import { DestructiveSubmitButton } from "molecules/ui/DestructiveSubmitButton/DestructiveSubmitButton";
import { translate } from "i18n/translate";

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
  description = translate("accountUi.ArchiveAccountButton.confirmDescription"),
  disabled,
  formId,
  label = translate("accountUi.ArchiveAccountButton.button"),
  pending,
  size,
  state,
  sx,
  title = translate("accountUi.ArchiveAccountButton.confirmTitle"),
}: ArchiveAccountButtonProps) {
  return (
    <DestructiveSubmitButton
      confirmLabel={translate("accountUi.ArchiveAccountButton.button")}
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
