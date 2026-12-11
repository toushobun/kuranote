"use client";

import { useState, type ReactNode } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { pickerDrawerMessages as m } from "config/transactionStepFlowMessages";
import { pickerColumnOptions, type PickerColumns } from "internal/user";
import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { designTokens } from "theme/theme";
import { amountKeypadZIndex } from "theme/zIndex";
import { suppressPressClick } from "./suppressPressClick";

export type PickerDrawerSettings = {
  actions?: {
    label: string;
    icon: ReactNode;
    onClick: () => void;
    disabled?: boolean;
  }[];
  columns: PickerColumns;
  pending?: boolean;
  onColumnsChange: (columns: PickerColumns) => void;
};

export function PickerDrawerHeader({
  title,
  closeLabel,
  onClose,
  settings,
  compact = false,
  handleTestId,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  settings?: PickerDrawerSettings;
  compact?: boolean;
  handleTestId?: string;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const closeMenu = () => setAnchor(null);
  useBackLayer(Boolean(anchor && settings), closeMenu, 1);

  return (
    <>
      <Box
        aria-hidden
        data-bottom-sheet-drag-header
        data-testid={handleTestId}
        sx={{
          display: "flex",
          flexShrink: 0,
          justifyContent: "center",
          ...(compact
            ? {
                alignItems: "center",
                alignSelf: "center",
                height: 24,
                width: 88,
              }
            : { pt: 1.25 }),
        }}
      >
        <Box
          sx={{
            bgcolor: "divider",
            borderRadius: `${designTokens.radius.full}px`,
            height: 4,
            width: compact ? 44 : 48,
          }}
        />
      </Box>
      <Stack
        data-bottom-sheet-drag-header
        direction="row"
        sx={{
          alignItems: "center",
          flexShrink: 0,
          justifyContent: "space-between",
          ...(compact ? {} : { px: 2.5, py: 0.75 }),
        }}
      >
        <Typography
          component="h2"
          variant="h6"
          sx={compact ? undefined : { fontWeight: 800 }}
        >
          {title}
        </Typography>
        <Stack direction="row">
          {settings && (
            <IconButton
              aria-label={m.settings}
              aria-haspopup="menu"
              aria-expanded={Boolean(anchor)}
              onClick={(event) => setAnchor(event.currentTarget)}
              sx={{ color: "text.secondary" }}
            >
              <SettingsOutlinedIcon />
            </IconButton>
          )}
          <IconButton
            aria-label={closeLabel}
            onClick={onClose}
            sx={compact ? undefined : { color: "text.secondary", mr: -1 }}
          >
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      </Stack>
      {settings && (
        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={closeMenu}
          sx={{
            zIndex: amountKeypadZIndex + 1,
            // 关闭后退出动画期间遮罩还在，会挡住紧接着的滑动；关闭即让触摸穿透到下面的列表。
            pointerEvents: anchor ? undefined : "none",
          }}
          slotProps={{
            // 手指碰到菜单外就立即关闭（点按、滑动都一样），不依赖 click / pointerup；
            // 遮罩禁止触摸平移，这次滑动不会滚动下面的页面；这次按压的 click 也会被吞掉，不会误选。
            backdrop: {
              onPointerDown: () => {
                suppressPressClick();
                closeMenu();
              },
              sx: { touchAction: "none" },
            },
            paper: {
              sx: {
                minWidth: 208,
                borderRadius: `${designTokens.radius.xl}px`,
              },
            },
          }}
        >
          {settings.actions?.map((action) => (
            <MenuItem
              key={action.label}
              disabled={action.disabled}
              onClick={() => {
                closeMenu();
                action.onClick();
              }}
            >
              <ListItemIcon>{action.icon}</ListItemIcon>
              <ListItemText>{action.label}</ListItemText>
            </MenuItem>
          ))}
          {!!settings.actions?.length && <Divider />}
          <Box sx={{ px: 2, py: 1 }}>
            <Typography
              variant="caption"
              color="textSecondary"
              sx={{ display: "block", fontWeight: 700, mb: 0.5 }}
            >
              {m.columns}
            </Typography>
            <ToggleButtonGroup
              aria-label={m.columns}
              exclusive
              fullWidth
              size="small"
              disabled={settings.pending}
              value={settings.columns}
              onChange={(_, value: PickerColumns | null) => {
                if (value !== null) settings.onColumnsChange(value);
              }}
              sx={{
                "& .MuiToggleButton-root": {
                  flex: 1,
                  textTransform: "none",
                  "&.Mui-selected": {
                    bgcolor: "primary.main",
                    color: "primary.contrastText",
                    "@media (hover: none)": {
                      "&:hover": { bgcolor: "primary.main" },
                    },
                    "@media (hover: hover)": {
                      "&:hover": { bgcolor: "primary.dark" },
                    },
                  },
                },
              }}
            >
              {pickerColumnOptions.map((columns) => (
                <ToggleButton key={columns} value={columns}>
                  {m.columnLabel(columns)}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>
        </Menu>
      )}
    </>
  );
}
