"use client";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import type { ReactNode } from "react";

import { SoftCard } from "atoms/ui/SoftCard";
import { designTokens } from "theme/theme";

type ListSearchFieldProps = {
  ariaLabel: string;
  /** 加载画面里显示同一个搜索框但不能输入。 */
  disabled?: boolean;
  /** 加载画面（disabled）里可以不传。 */
  onChange?: (value: string) => void;
  placeholder: string;
  /** 搜索框右边的按钮（如多选的「选择」）。 */
  trailing?: ReactNode;
  value: string;
};

/** 管理列表页顶部的圆角搜索框。商家管理、分类管理共用。 */
export function ListSearchField({
  ariaLabel,
  disabled = false,
  onChange,
  placeholder,
  trailing,
  value,
}: ListSearchFieldProps) {
  return (
    <Stack direction="row" spacing={1}>
      <SoftCard
        sx={{
          borderRadius: `${designTokens.radius.full}px`,
          flex: 1,
          minWidth: 0,
          p: 0,
        }}
      >
        <TextField
          disabled={disabled}
          fullWidth
          onChange={(event) => onChange?.(event.target.value)}
          placeholder={placeholder}
          size="small"
          slotProps={{
            htmlInput: { "aria-label": ariaLabel, enterKeyHint: "search" },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon color="action" />
                </InputAdornment>
              ),
            },
          }}
          sx={{
            "& .MuiOutlinedInput-notchedOutline": { border: 0 },
            "& .MuiOutlinedInput-root": {
              borderRadius: `${designTokens.radius.full}px`,
              px: 0.75,
            },
          }}
          type="search"
          value={value}
        />
      </SoftCard>
      {trailing}
    </Stack>
  );
}
