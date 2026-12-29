import type { ReactNode } from "react";
import { defaultPickerColumns, type PickerColumns } from "internal/user";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { alpha, type SxProps, type Theme } from "@mui/material/styles";
import { designTokens } from "theme/theme";

/** 每行显示数量对应的格子尺寸：越多越紧凑，名字最多两行，放不下就省略。 */
const gridMetrics = {
  3: {
    minHeight: 92,
    padding: 0.75,
    icon: 48,
    iconFont: "2rem",
    labelFont: "0.875rem",
    gap: 0.75,
  },
  4: {
    minHeight: 84,
    padding: 0.25,
    icon: 40,
    iconFont: "1.75rem",
    labelFont: "0.75rem",
    gap: 0.5,
  },
  5: {
    minHeight: 72,
    padding: 0.25,
    icon: 34,
    iconFont: "1.5rem",
    labelFont: "0.6875rem",
    gap: 0.375,
  },
  6: {
    minHeight: 64,
    padding: 0.125,
    icon: 28,
    iconFont: "1.25rem",
    labelFont: "0.625rem",
    gap: 0.25,
  },
} as const satisfies Record<PickerColumns, unknown>;

export function pickerGridMetrics(columns: PickerColumns) {
  return gridMetrics[columns];
}

export function PickerGridCell({
  label,
  subtitle,
  icon,
  selected = false,
  disabled = false,
  columns = defaultPickerColumns,
  labelSx,
  radioLabel,
  onClick,
}: {
  label: string;
  subtitle?: string;
  icon?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  columns?: PickerColumns;
  /** 名称的额外样式（如账户名按持有人个性色显示）。 */
  labelSx?: SxProps<Theme>;
  /** 传入时按单选项（role="radio"）朗读，用于在 radiogroup 里选一个（如收支账户）。 */
  radioLabel?: string;
  onClick: () => void;
}) {
  const metrics = pickerGridMetrics(columns);
  return (
    <ButtonBase
      {...(radioLabel
        ? { "aria-checked": selected, "aria-label": radioLabel, role: "radio" }
        : { "aria-pressed": selected })}
      disabled={disabled}
      onClick={onClick}
      sx={(theme) => ({
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        gap: 0.5,
        minWidth: 0,
        minHeight: metrics.minHeight,
        p: metrics.padding,
        border: 1,
        borderColor: selected
          ? `var(--user-theme-field-card-selected-border, ${theme.palette.primary.main})`
          : "transparent",
        borderRadius: `${designTokens.radius.item}px`,
        bgcolor: selected
          ? `var(--user-theme-field-card-selected-bg, ${alpha(theme.palette.primary.main, 0.12)})`
          : "transparent",
        color: selected
          ? `var(--user-theme-action-text, ${theme.palette.primary.main})`
          : "text.primary",
        "&.Mui-disabled": { opacity: 0.45 },
      })}
    >
      <Box
        aria-hidden
        sx={{
          height: metrics.icon,
          display: "grid",
          placeItems: "center",
          fontSize: metrics.iconFont,
        }}
      >
        {icon}
      </Box>
      <Typography
        variant="body2"
        sx={[
          {
            fontWeight: selected ? 700 : 400,
            fontSize: metrics.labelFont,
            width: "100%",
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 2,
            overflow: "hidden",
            overflowWrap: "anywhere",
          },
          ...(Array.isArray(labelSx) ? labelSx : [labelSx]),
        ]}
      >
        {label}
      </Typography>
      {subtitle && (
        <Typography
          variant="caption"
          color="textSecondary"
          noWrap
          sx={{ width: "100%" }}
        >
          {subtitle}
        </Typography>
      )}
    </ButtonBase>
  );
}
