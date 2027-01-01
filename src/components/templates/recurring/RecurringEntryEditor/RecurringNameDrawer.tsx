"use client";

import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import { useState } from "react";

import { translate } from "i18n/translate";
import { recurringNameMaxLength } from "internal/recurring";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { designTokens } from "theme/theme";

/** 名称：空着就用商家或账户名显示。 */
export function RecurringNameDrawer({
  name,
  onClose,
  onConfirm,
  open,
  placeholder,
}: {
  name: string | null;
  onClose: () => void;
  onConfirm: (name: string | null) => void;
  open: boolean;
  placeholder: string;
}) {
  const [value, setValue] = useState(name ?? "");
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setValue(name ?? "");
  }
  const confirm = () => onConfirm(value.trim() || null);

  return (
    <BottomEditorDrawer
      closeLabel={translate("recurring.close")}
      footer={
        <Button
          fullWidth
          onClick={confirm}
          sx={{ borderRadius: `${designTokens.radius.full}px` }}
          variant="contained"
        >
          {translate("recurring.confirm")}
        </Button>
      }
      onClose={onClose}
      open={open}
      title={translate("recurring.name")}
    >
      <TextField
        autoComplete="off"
        fullWidth
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          confirm();
        }}
        placeholder={placeholder}
        slotProps={{
          htmlInput: {
            "aria-label": translate("recurring.name"),
            enterKeyHint: "done",
            maxLength: recurringNameMaxLength,
          },
        }}
        sx={{
          "& .MuiOutlinedInput-root": {
            borderRadius: `${designTokens.radius.item}px`,
          },
        }}
        value={value}
      />
    </BottomEditorDrawer>
  );
}
