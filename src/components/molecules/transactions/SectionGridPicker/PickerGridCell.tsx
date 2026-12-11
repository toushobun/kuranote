import type { ReactNode } from "react";
import { defaultPickerColumns, type PickerColumns } from "internal/user";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { designTokens } from "theme/theme";

export function PickerGridCell({
  label,
  subtitle,
  icon,
  selected = false,
  disabled = false,
  columns = defaultPickerColumns,
  onClick,
}: {
  label: string;
  subtitle?: string;
  icon?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  columns?: PickerColumns;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      sx={(theme) => ({
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        gap: 0.5,
        minWidth: 0,
        minHeight: columns === 4 ? 84 : 92,
        p: columns === 4 ? 0.25 : 0.75,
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
          height: columns === 4 ? 40 : 48,
          display: "grid",
          placeItems: "center",
          fontSize: columns === 4 ? "1.75rem" : "2rem",
        }}
      >
        {icon}
      </Box>
      <Typography
        variant="body2"
        sx={{
          fontWeight: selected ? 700 : 400,
          fontSize: columns === 4 ? "0.75rem" : undefined,
          width: "100%",
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 2,
          overflow: "hidden",
          overflowWrap: "anywhere",
        }}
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
