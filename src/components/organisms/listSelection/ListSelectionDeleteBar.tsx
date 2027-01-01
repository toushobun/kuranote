"use client";

import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Portal from "@mui/material/Portal";

import { translate } from "i18n/translate";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { designTokens } from "theme/theme";
import { listSelectionBarZIndex } from "theme/zIndex";

type ListSelectionDeleteBarProps = {
  count: number;
  onDelete: () => void;
  /** 计数单位，如「笔」「个商家」。 */
  unit: string;
};

/** 多选时代替底部导航的操作栏，目前只有删除（#1327）。 */
export function ListSelectionDeleteBar({
  count,
  onDelete,
  unit,
}: ListSelectionDeleteBarProps) {
  return (
    <Portal>
      <Box
        sx={{
          backdropFilter: "blur(20px)",
          bgcolor: "var(--user-theme-nav-bg)",
          borderTop: "1px solid var(--user-theme-nav-border)",
          bottom: 0,
          boxShadow: "0 -8px 24px var(--user-theme-fab-shadow)",
          boxSizing: "border-box",
          left: 0,
          // 和底部导航（含向上溢出的记账按钮）一样高，正好盖住。
          minHeight: bottomNavigationLayout.shellPaddingBottom,
          pb: bottomNavigationLayout.safeAreaPaddingBottom,
          position: "fixed",
          pt: 1.5,
          right: 0,
          WebkitBackdropFilter: "blur(20px)",
          zIndex: listSelectionBarZIndex,
        }}
      >
        <Container maxWidth="md">
          <Button
            color="error"
            disabled={count === 0}
            disableElevation
            fullWidth
            onClick={onDelete}
            startIcon={<DeleteOutlineRoundedIcon />}
            sx={{
              borderRadius: `${designTokens.radius.full}px`,
              fontSize: 16,
              fontWeight: 900,
              minHeight: 48,
            }}
            variant="contained"
          >
            {translate("listSelection.delete", { count: String(count), unit })}
          </Button>
        </Container>
      </Box>
    </Portal>
  );
}
