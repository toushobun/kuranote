"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import type { Theme } from "@mui/material/styles";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import Box from "@mui/material/Box";
import { BottomSheetDrawer } from "molecules/ui/BottomSheetDrawer/BottomSheetDrawer";
import { PickerDrawerHeader } from "molecules/transactions/PickerDrawerHeader/PickerDrawerHeader";
import { pickerDrawerBodyWithoutFooterSx } from "molecules/transactions/PickerDrawerHeader/pickerDrawerStyles";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Link from "next/link";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { useNavigationTransitionClick } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { appZIndex } from "theme/zIndex";
import { designTokens } from "theme/theme";

export function MerchantAddSheet({
  onClose,
  onPreset,
  open,
}: {
  onClose: () => void;
  onPreset: () => void;
  open: boolean;
}) {
  // 手动填写打开全屏的新增商家页：从这一行圆形展开（#1383）。
  const revealManual = useNavigationTransitionClick(
    routePaths.merchantsNew,
    "expand",
  );
  return (
    <BottomSheetDrawer
      sx={{ zIndex: appZIndex.bottomSheet }}
      onClose={onClose}
      open={open}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-label": translate("merchantPreset.chooserTitle"),
          sx: {
            mx: "auto",
            width: "100%",
            maxWidth: 560,
            borderTopLeftRadius: `${designTokens.radius.xl}px`,
            borderTopRightRadius: `${designTokens.radius.xl}px`,
          },
        },
      }}
    >
      <PickerDrawerHeader
        title={translate("merchantPreset.chooserTitle")}
        closeLabel={translate("merchantPreset.close")}
        onClose={onClose}
      />
      <Box sx={pickerDrawerBodyWithoutFooterSx}>
        <List sx={{ display: "grid", gap: 1 }}>
          <ListItemButton onClick={onPreset} sx={choiceSx}>
            <ListItemIcon sx={choiceIconSx}>
              <StorefrontRoundedIcon />
            </ListItemIcon>
            <ListItemText primary={translate("merchantPreset.fromPreset")} />
            <ChevronRightRoundedIcon color="action" />
          </ListItemButton>
          <ListItemButton
            component={Link}
            href={routePaths.merchantsNew}
            onClick={revealManual}
            sx={choiceSx}
          >
            <ListItemIcon sx={choiceIconSx}>
              <EditRoundedIcon />
            </ListItemIcon>
            <ListItemText primary={translate("merchantPreset.manual")} />
            <ChevronRightRoundedIcon color="action" />
          </ListItemButton>
        </List>
      </Box>
    </BottomSheetDrawer>
  );
}

const choiceSx = {
  border: "1px solid",
  borderColor: "divider",
  borderRadius: `${designTokens.radius.item}px`,
  p: 2,
};
const choiceIconSx = {
  alignItems: "center",
  justifyContent: "center",
  bgcolor: "var(--user-theme-icon-badge-bg)",
  color: "var(--user-theme-action-text)",
  borderRadius: "50%",
  minWidth: (theme: Theme) => theme.spacing(5),
  height: (theme: Theme) => theme.spacing(5),
  mr: 2,
};
