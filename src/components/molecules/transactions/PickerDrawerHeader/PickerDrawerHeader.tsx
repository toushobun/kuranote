"use client";

import { useState, type ReactNode } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { translate } from "i18n/translate";
import {
  pickerColumnOptions,
  pickerFrequentCountRange,
  type PickerColumns,
} from "internal/user";
import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { BottomSheetHandle } from "molecules/ui/BottomSheetDrawer/BottomSheetHandle";
import { designTokens } from "theme/theme";
import { amountKeypadZIndex } from "theme/zIndex";
import { PickerSettingSlider } from "./PickerSettingSlider";
import { suppressPressClick } from "./suppressPressClick";

const frequentCountMarks = [
  pickerFrequentCountRange.min,
  12,
  pickerFrequentCountRange.max,
].map((value) => ({ value, label: String(value) }));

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
  /** 顶部「常用」「推荐」段最多显示几个（只有商家、账户抽屉有）。 */
  frequentCount?: {
    label: string;
    value: number;
    pending?: boolean;
    onChange: (count: number) => void;
  };
};

export function PickerDrawerHeader({
  title,
  closeLabel,
  onClose,
  settings,
  handleTestId,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  settings?: PickerDrawerSettings;
  handleTestId?: string;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const closeMenu = () => setAnchor(null);
  useBackLayer(Boolean(anchor && settings), closeMenu, 1);

  return (
    <>
      <BottomSheetHandle testId={handleTestId} />
      <Stack
        data-bottom-sheet-drag-header
        direction="row"
        sx={{
          alignItems: "center",
          flexShrink: 0,
          justifyContent: "space-between",
          px: 2.5,
          py: 0.75,
        }}
      >
        <Typography component="h2" variant="h6" sx={{ fontWeight: 800 }}>
          {title}
        </Typography>
        <Stack direction="row">
          {settings && (
            <IconButton
              aria-label={translate(
                "transactionStepFlow.pickerDrawer.settings",
              )}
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
            sx={{ color: "text.secondary", mr: -1 }}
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
          <PickerSettingSlider
            label={translate("transactionStepFlow.pickerDrawer.columns")}
            value={settings.columns}
            min={pickerColumnOptions[0]}
            max={pickerColumnOptions[pickerColumnOptions.length - 1]}
            marks={pickerColumnOptions.map((value) => ({
              value,
              label: String(value),
            }))}
            pending={settings.pending}
            onCommit={(value) => {
              const columns = pickerColumnOptions.find(
                (option) => option === value,
              );
              if (columns !== undefined) settings.onColumnsChange(columns);
            }}
          />
          {settings.frequentCount && (
            <PickerSettingSlider
              label={settings.frequentCount.label}
              value={settings.frequentCount.value}
              min={pickerFrequentCountRange.min}
              max={pickerFrequentCountRange.max}
              marks={frequentCountMarks}
              pending={settings.frequentCount.pending}
              onCommit={settings.frequentCount.onChange}
            />
          )}
        </Menu>
      )}
    </>
  );
}
