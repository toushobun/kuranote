import type { Theme } from "@mui/material/styles";
import { primaryActionButtonNoHoverBrightenSx } from "atoms/ui/PrimaryActionButton/primaryActionButtonSx";
import { bottomSheetSafeAreaPaddingBottom } from "molecules/ui/BottomSheetDrawer/bottomSheetStyles";
import { designTokens } from "theme/theme";

export const pickerDrawerBodySx = {
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  overscrollBehaviorY: "none",
  px: 2.5,
  pb: 1.5,
};

export const pickerDrawerBodyWithoutFooterSx = {
  ...pickerDrawerBodySx,
  pb: (theme: Theme) =>
    `calc(${theme.spacing(1.5)} + ${bottomSheetSafeAreaPaddingBottom})`,
};

export const pickerDrawerFooterSx = {
  bgcolor: "background.paper",
  borderTop: "1px dashed",
  borderColor: "divider",
  flexShrink: 0,
  px: 2.5,
  pt: 1.25,
  pb: (theme: Theme) =>
    `calc(${theme.spacing(2)} + ${bottomSheetSafeAreaPaddingBottom})`,
};

export const pickerDrawerDoneButtonSx = {
  borderRadius: `${designTokens.radius.md}px`,
  fontWeight: 700,
  minHeight: 48,
  ...primaryActionButtonNoHoverBrightenSx,
};
