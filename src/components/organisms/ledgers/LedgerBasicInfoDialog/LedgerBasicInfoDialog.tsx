"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useId, useState, type FormEvent } from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import { ledgerCurrencyOptions } from "types/ledgers";

export type LedgerBasicInfoField = "ledgerName" | "baseCurrency";

const ledgerNameMaxLength = 100;

type LedgerBasicInfoDialogProps = {
  field: LedgerBasicInfoField;
  initialValue: string;
  onClose: () => void;
  /** 保存成功返回 true，由调用方关闭弹窗；失败时弹窗保持打开。 */
  onSubmit: (value: string) => Promise<boolean>;
};

/** 账本设置页修改账本名称 / 默认货币的弹窗，点保存后立即生效。 */
export function LedgerBasicInfoDialog({
  field,
  initialValue,
  onClose,
  onSubmit,
}: LedgerBasicInfoDialogProps) {
  const titleId = useId();
  const [value, setValue] = useState(initialValue);
  const [pending, setPending] = useState(false);
  const isName = field === "ledgerName";
  const submittedValue = isName ? value.trim() : value;
  const canSave = submittedValue !== "" && submittedValue !== initialValue;
  const label = isName
    ? translate("ledger.settingsPage.ledgerName")
    : translate("ledger.settingsPage.baseCurrency");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || pending) return;

    setPending(true);
    try {
      if (await onSubmit(submittedValue)) onClose();
    } finally {
      setPending(false);
    }
  }

  return (
    <KeyboardAwareDialog
      aria-labelledby={titleId}
      fullWidth
      maxWidth="xs"
      onClose={pending ? undefined : onClose}
      open
    >
      <Box component="form" noValidate onSubmit={handleSubmit}>
        <DialogTitle id={titleId}>{label}</DialogTitle>
        <DialogContent>
          {isName ? (
            <TextField
              autoComplete="off"
              autoFocus
              disabled={pending}
              fullWidth
              label={label}
              margin="dense"
              onChange={(event) => setValue(event.target.value)}
              slotProps={{ htmlInput: { maxLength: ledgerNameMaxLength } }}
              value={value}
            />
          ) : (
            <TextField
              disabled={pending}
              fullWidth
              label={label}
              margin="dense"
              onChange={(event) => setValue(event.target.value)}
              select
              value={value}
            >
              {ledgerCurrencyOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
              {!ledgerCurrencyOptions.some(
                (option) => option.value === initialValue,
              ) ? (
                <MenuItem value={initialValue}>{initialValue}</MenuItem>
              ) : null}
            </TextField>
          )}
        </DialogContent>
        <DialogActions sx={actionsSx}>
          <Button
            disabled={pending}
            onClick={onClose}
            type="button"
            variant="outlined"
          >
            {translate("ledger.settingsPage.cancel")}
          </Button>
          <ActionButton
            disabled={!canSave && !pending}
            pending={pending}
            pendingLabel={translate("actionPending.save")}
            type="submit"
            variant="contained"
          >
            {translate("ledger.settingsPage.save")}
          </ActionButton>
        </DialogActions>
      </Box>
    </KeyboardAwareDialog>
  );
}

const actionsSx = {
  px: 3,
  pb: 2.5,
};
