import type { ReactNode } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { designTokens } from "theme/theme";

export function PickerGridCell({
  label,
  icon,
  selected = false,
  disabled = false,
  add = false,
  onClick,
}: {
  label: string;
  icon?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  add?: boolean;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      aria-pressed={add ? undefined : selected}
      disabled={disabled}
      onClick={onClick}
      sx={(theme) => ({
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        gap: 0.5,
        minWidth: 0,
        minHeight: 92,
        p: 0.75,
        border: 1,
        borderColor: selected
          ? `var(--user-theme-field-card-selected-border, ${theme.palette.primary.main})`
          : "transparent",
        borderRadius: `${designTokens.radius.item}px`,
        bgcolor: selected
          ? `var(--user-theme-field-card-selected-bg, ${alpha(theme.palette.primary.main, 0.12)})`
          : "transparent",
        color:
          selected || add
            ? `var(--user-theme-action-text, ${theme.palette.primary.main})`
            : "text.primary",
        "&.Mui-disabled": { opacity: 0.45 },
      })}
    >
      {add ? (
        <Box
          sx={{
            width: 48,
            height: 48,
            border: "1px dashed",
            borderColor: "currentColor",
            borderRadius: `${designTokens.radius.full}px`,
            display: "grid",
            placeItems: "center",
          }}
        >
          <AddRoundedIcon />
        </Box>
      ) : (
        <Box
          aria-hidden
          sx={{
            height: 48,
            display: "grid",
            placeItems: "center",
            fontSize: "2rem",
          }}
        >
          {icon}
        </Box>
      )}
      <Typography
        variant="body2"
        sx={{
          fontWeight: selected ? 700 : 400,
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 2,
          overflow: "hidden",
          overflowWrap: "anywhere",
        }}
      >
        {label}
      </Typography>
    </ButtonBase>
  );
}
