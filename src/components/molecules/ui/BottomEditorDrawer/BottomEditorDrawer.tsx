"use client";

import Box from "@mui/material/Box";
import { BottomSheetDrawer } from "molecules/ui/BottomSheetDrawer/BottomSheetDrawer";
import Slide, { type SlideProps } from "@mui/material/Slide";
import Stack from "@mui/material/Stack";
import { useCallback, useRef, type ReactNode } from "react";

import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { designTokens } from "theme/theme";
import {
  PickerDrawerHeader,
  type PickerDrawerSettings,
} from "molecules/transactions/PickerDrawerHeader/PickerDrawerHeader";
import {
  pickerDrawerBodySx,
  pickerDrawerFooterSx,
} from "molecules/transactions/PickerDrawerHeader/pickerDrawerStyles";

function DrawerSlide({ in: open, onExited, ...props }: SlideProps) {
  // #1074：恢复抽屉与退出动画结束同次提交时，忽略旧的退出回调。
  return <Slide {...props} in={open} onExited={open ? undefined : onExited} />;
}

export function BottomEditorDrawer({
  children,
  closeLabel,
  footer,
  onClose,
  open,
  suspended = false,
  title,
  zIndex,
  height,
  pickerSettings,
}: {
  children: ReactNode;
  closeLabel: string;
  footer?: ReactNode;
  onClose: () => void;
  open: boolean;
  suspended?: boolean;
  title: string;
  zIndex?: number;
  height?: string;
  pickerSettings?: PickerDrawerSettings;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const getSlideContainer = useCallback(() => rootRef.current!, []);
  useBackLayer(open && !suspended, onClose);

  return (
    <BottomSheetDrawer
      ref={rootRef}
      open={open && !suspended}
      ModalProps={{ keepMounted: suspended }}
      onClose={onClose}
      sx={{
        zIndex,
        visibility: suspended ? "hidden" : undefined,
      }}
      slots={{ transition: DrawerSlide }}
      slotProps={{
        transition: { container: getSlideContainer } as Partial<SlideProps>,
        paper: {
          sx: {
            borderRadius: `${designTokens.radius.lg}px ${designTokens.radius.lg}px 0 0`,
            maxHeight: "90dvh",
          },
        },
      }}
    >
      <Stack
        spacing={pickerSettings ? 0 : 2}
        sx={{
          p: pickerSettings ? 0 : 2,
          pb: pickerSettings ? 0 : "max(16px, env(safe-area-inset-bottom))",
          minHeight: 0,
          maxHeight: "90dvh",
          height,
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        <PickerDrawerHeader
          title={title}
          closeLabel={closeLabel}
          onClose={onClose}
          settings={pickerSettings}
          compact={!pickerSettings}
          handleTestId="bottom-editor-drag-handle"
        />
        <Box
          data-testid="bottom-editor-scroll-content"
          sx={
            pickerSettings
              ? { ...pickerDrawerBodySx, overflow: "hidden" }
              : { flex: "1 1 auto", overflowY: "auto", minHeight: 0 }
          }
        >
          {children}
        </Box>
        {pickerSettings ? (
          <Box sx={pickerDrawerFooterSx}>{footer}</Box>
        ) : (
          footer
        )}
      </Stack>
    </BottomSheetDrawer>
  );
}
