"use client";

import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { translate } from "i18n/translate";
import { statusBarBlurClearance } from "theme/statusBarBlur";

/**
 * 先显示上次内容时的「获取最新信息」（#1171 本地缓存，用户 2027-01-03 选右上角小字）。
 * 没有底色、不挡点击，新内容一到跟着页面一起消失。
 * - fixed：右上角没有按钮的页面（首页、我的），固定在右上角，避开 App 模式状态栏下的模糊带。
 * - inline：放在页面标题右边（明细、统计右上角有按钮）。
 */
export function PageRefreshingIndicator({
  placement,
}: {
  placement: "fixed" | "inline";
}) {
  return (
    <Stack
      aria-live="polite"
      direction="row"
      role="status"
      spacing={0.6}
      sx={{
        alignItems: "center",
        color: "text.secondary",
        flexShrink: 0,
        pointerEvents: "none",
        whiteSpace: "nowrap",
        ...(placement === "fixed"
          ? {
              position: "fixed",
              right: 14,
              top: `calc(env(safe-area-inset-top, 0px) + ${statusBarBlurClearance} + 12px)`,
              zIndex: (theme) => theme.zIndex.appBar + 1,
            }
          : { ml: 1 }),
      }}
    >
      <CircularProgress color="inherit" size={12} thickness={5} />
      <Typography variant="caption" sx={{ color: "inherit", fontWeight: 600 }}>
        {translate("appUi.pageRefreshing")}
      </Typography>
    </Stack>
  );
}
