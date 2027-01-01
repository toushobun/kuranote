"use client";

import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import type { KeyboardEvent } from "react";
import { translate } from "i18n/translate";
import { designTokens } from "theme/theme";

export function PickerSearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <TextField
      fullWidth
      size="small"
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{
        htmlInput: {
          "aria-label": placeholder,
          enterKeyHint: "search",
          onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.currentTarget.blur();
          },
        },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon color="action" fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: value ? (
            <InputAdornment position="end">
              <IconButton
                aria-label={translate(
                  "transactionStepFlow.pickerSearch.clearSearch",
                )}
                edge="end"
                onClick={() => onChange("")}
                size="small"
              >
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
      sx={{
        flexShrink: 0,
        "& .MuiOutlinedInput-root": {
          borderRadius: `${designTokens.radius.md}px`,
        },
      }}
    />
  );
}
