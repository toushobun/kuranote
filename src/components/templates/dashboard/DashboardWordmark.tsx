import Box from "@mui/material/Box";

import { appName, appWordmarkSrc } from "config/appName";

import { dashboardHeroLayout as heroLayout } from "./dashboardLayout";

// 首页与首页骨架共用的「暮记」字标，加载中也直接显示。
export function DashboardWordmark() {
  return (
    <Box
      aria-label={appName}
      role="img"
      sx={{
        aspectRatio: heroLayout.titleLogoAspectRatio,
        background: "var(--user-theme-title-gradient)",
        height: heroLayout.titleLogoHeight,
        left: heroLayout.titleOffsetLeft,
        // iOS Safari 15.4 以前只认 -webkit- 前缀。
        WebkitMask: `url(${appWordmarkSrc}) left top / contain no-repeat`,
        mask: `url(${appWordmarkSrc}) left top / contain no-repeat`,
        position: "relative",
        top: heroLayout.titleOffsetTop,
      }}
    />
  );
}
