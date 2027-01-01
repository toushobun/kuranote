import Box from "@mui/material/Box";

import { getAppName, appWordmarkPawSrc, appWordmarkSrc } from "config/appName";

import { dashboardHeroLayout as heroLayout } from "./dashboardLayout";

// 单色遮罩图按主题填标题渐变色。
function themedMaskSx(src: string) {
  const mask = `url(${src}) left top / contain no-repeat`;

  return {
    background: "var(--user-theme-title-gradient)",
    // iOS Safari 15.4 以前只认 -webkit- 前缀。
    WebkitMask: mask,
    mask,
  };
}

// 首页与首页骨架共用的「暮记」字标（右上角带一个小爪印），加载中也直接显示。
export function DashboardWordmark() {
  return (
    <Box
      aria-label={getAppName()}
      role="img"
      sx={{
        alignItems: "flex-start",
        alignSelf: "flex-start",
        display: "flex",
        gap: heroLayout.titlePawGap,
        left: heroLayout.titleOffsetLeft,
        position: "relative",
        top: heroLayout.titleOffsetTop,
      }}
    >
      <Box
        sx={{
          ...themedMaskSx(appWordmarkSrc),
          aspectRatio: heroLayout.titleLogoAspectRatio,
          height: heroLayout.titleLogoHeight,
        }}
      />
      <Box
        sx={{
          ...themedMaskSx(appWordmarkPawSrc),
          height: heroLayout.titlePawSize,
          mt: heroLayout.titlePawOffsetTop,
          opacity: heroLayout.titlePawOpacity,
          transform: `rotate(${heroLayout.titlePawRotate}deg)`,
          width: heroLayout.titlePawSize,
        }}
      />
    </Box>
  );
}
