"use client";

import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";

import { KuraItemIcon } from "atoms/icons";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { designTokens } from "theme/theme";
import { userThemeCardBorderSx } from "theme/userThemeCardSx";

import { transactionFilterMessages as m } from "../transactionFilterConfig";
import type {
  TransactionActiveFilterChip,
  TransactionActiveFilterKey,
} from "../transactionFilterUtils";

/** 明细页当前的筛选条件（#1310）：横向排开，点标签去掉该条件。 */
export function TransactionActiveFilterBar({
  chips,
  disabled = false,
  onClear,
  onRemove,
}: {
  chips: TransactionActiveFilterChip[];
  disabled?: boolean;
  onClear: () => void;
  onRemove: (key: TransactionActiveFilterKey) => void;
}) {
  return (
    <Stack direction="row" sx={barSx}>
      {chips.map((chip) => (
        <Chip
          key={chip.key}
          aria-label={m.removeChip(chip.label)}
          deleteIcon={<CloseRoundedIcon aria-hidden />}
          disabled={disabled}
          icon={chipIcon(chip)}
          label={chip.label}
          onClick={() => onRemove(chip.key)}
          onDelete={() => onRemove(chip.key)}
          sx={chipSx}
        />
      ))}
      <Button
        disabled={disabled}
        onClick={onClear}
        size="small"
        sx={clearButtonSx}
      >
        {m.clearAll}
      </Button>
    </Stack>
  );
}

function chipIcon(chip: TransactionActiveFilterChip) {
  if (chip.avatar) {
    return (
      <Box sx={chipIconSx}>
        <EntityAvatar
          iconUrl={chip.avatar.iconUrl}
          kind={chip.avatar.kind}
          name={chip.label}
          size={20}
          toneKey={chip.avatar.id}
        />
      </Box>
    );
  }
  if (chip.iconName !== undefined) {
    return (
      <Box sx={chipIconSx}>
        <KuraItemIcon name={chip.iconName} />
      </Box>
    );
  }
  return undefined;
}

const barSx = {
  alignItems: "center",
  gap: 0.8,
  // 横向滑动时标签可以滑到屏幕边缘。
  mx: -1,
  overflowX: "auto",
  px: 1,
  scrollbarWidth: "none",
  "&::-webkit-scrollbar": { display: "none" },
};

const chipSx = {
  ...userThemeCardBorderSx,
  bgcolor: "var(--user-theme-field-card-selected-bg)",
  borderColor: "var(--user-theme-action-bg)",
  borderRadius: `${designTokens.radius.item}px`,
  color: "var(--user-theme-action-bg)",
  flexShrink: 0,
  fontSize: 13,
  fontWeight: 800,
  height: 34,
  "@media (hover: hover)": {
    "&&.MuiChip-clickable:hover": {
      bgcolor: "var(--user-theme-badge-bg)",
    },
  },
  "& .MuiChip-deleteIcon": {
    color: "var(--user-theme-action-bg)",
    fontSize: 16,
    opacity: 0.7,
  },
};

const chipIconSx = {
  alignItems: "center",
  display: "inline-flex",
  fontSize: 16,
  ml: "8px !important",
};

const clearButtonSx = {
  color: "text.secondary",
  flexShrink: 0,
  fontSize: 13,
  fontWeight: 800,
  minWidth: "auto",
};
