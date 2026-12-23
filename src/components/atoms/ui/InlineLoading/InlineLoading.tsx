import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";

import { actionPendingMessages } from "config/actionPendingMessages";
import { designTokens } from "theme/theme";

/**
 * 同一页面内继续加载（展开分组、加载更多、切换筛选等）统一显示的居中小转圈。
 * 进入新页面才用骨架。
 */
export function InlineLoading({
  label = actionPendingMessages.load,
}: {
  label?: string;
}) {
  return (
    <Stack
      sx={{
        alignItems: "center",
        justifyContent: "center",
        minHeight: designTokens.size.inlineLoadingMinHeight,
      }}
    >
      <CircularProgress
        aria-label={label}
        size={designTokens.size.inlineLoadingSpinner}
        sx={{ color: "var(--user-theme-action-text)" }}
      />
    </Stack>
  );
}
