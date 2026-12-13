import { BottomSlideTransition } from "molecules/ui/BottomSlideTransition";
import Box from "@mui/material/Box";
import { BottomSheetDialog } from "molecules/ui/BottomSheetDialog/BottomSheetDialog";
import DialogContent from "@mui/material/DialogContent";
import { type ReactNode } from "react";

import { useUserTheme } from "theme/UserThemeProvider";
import type { UserThemeKey } from "theme/userThemeTokens";

const accountIllustrationByTheme = {
  amberWarmth:
    "/assets/kura-account-form/account_illustration_amber_warmth.png",
  deepSeaStarlight:
    "/assets/kura-account-form/account_illustration_deep_sea.png",
  emeraldMorning:
    "/assets/kura-account-form/account_illustration_emerald_morning.png",
  flameRed: "/assets/kura-account-form/account_illustration_crimson_flame.png",
  lavenderDream:
    "/assets/kura-account-form/account_illustration_lavender_dream.png",
  sakuraStory:
    "/assets/kura-account-form/account_illustration_sakura_story.png",
} satisfies Record<UserThemeKey, string>;

type AccountFormDialogShellProps = {
  children: ReactNode;
  illustrationSlot?: ReactNode;
  onClose: () => void;
  open: boolean;
  /** 弹层标题元素的 ID，作为弹层的无障碍名称。 */
  titleId?: string;
};

export function AccountFormDialogShell({
  children,
  illustrationSlot,
  onClose,
  open,
  titleId,
}: AccountFormDialogShellProps) {
  return (
    <BottomSheetDialog
      aria-labelledby={titleId}
      disableEnforceFocus
      fullWidth
      maxWidth="xs"
      onClose={onClose}
      open={open}
      slots={{ transition: BottomSlideTransition }}
      slotProps={{
        paper: {
          sx: {
            overflow: "visible",
            position: "relative",
          },
        },
      }}
    >
      {illustrationSlot != null && (
        <Box
          aria-hidden="true"
          sx={{
            pointerEvents: "none",
            position: "absolute",
            right: { xs: 16, sm: 24 },
            top: { xs: 8, sm: 4 },
            zIndex: 1,
          }}
        >
          {illustrationSlot}
        </Box>
      )}
      <DialogContent sx={{ overflow: "auto", px: { xs: 2.4, sm: 3 }, py: 2.4 }}>
        {children}
      </DialogContent>
    </BottomSheetDialog>
  );
}

export function AccountDialogIllustrationSlot() {
  const { themeKey } = useUserTheme();
  const illustrationSrc = accountIllustrationByTheme[themeKey];

  return (
    <Box
      alt=""
      aria-hidden="true"
      component="img"
      src={illustrationSrc}
      sx={{
        display: "block",
        height: { xs: 120, sm: 136 },
        objectFit: "contain",
        width: { xs: 120, sm: 136 },
      }}
    />
  );
}
