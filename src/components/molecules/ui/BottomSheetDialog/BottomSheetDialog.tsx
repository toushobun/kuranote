"use client";

import Box from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  KeyboardAwareDialog,
  type KeyboardAwareDialogProps,
} from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import { designTokens } from "theme/theme";

export function BottomSheetDialog({
  children,
  sx,
  ...props
}: Omit<KeyboardAwareDialogProps, "bottomSheet">) {
  const theme = useTheme();
  const bottomSheet = useMediaQuery(theme.breakpoints.down("sm"));
  return (
    <KeyboardAwareDialog
      {...props}
      bottomSheet={bottomSheet}
      sx={[
        bottomSheet && {
          "& .MuiDialog-container": { alignItems: "flex-end" },
          "& .MuiDialog-paper": {
            m: 0,
            width: "100%",
            maxHeight: "calc(100% - 24px)",
            borderRadius: `${designTokens.radius.lg}px ${designTokens.radius.lg}px 0 0`,
          },
        },
        ...(Array.isArray(sx) ? sx : [sx ?? {}]),
      ]}
    >
      {bottomSheet && (
        <Box
          aria-hidden
          sx={{
            bgcolor: "divider",
            borderRadius: `${designTokens.radius.full}px`,
            flexShrink: 0,
            height: 4,
            mt: 2.4,
            mx: "auto",
            width: 40,
          }}
        />
      )}
      {children}
    </KeyboardAwareDialog>
  );
}
