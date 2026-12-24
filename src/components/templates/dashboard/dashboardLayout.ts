import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import {
  mainPageFullBleedSx,
  mainPageGutterX,
} from "templates/layout/mainPageGutter";

export const dashboardHeroLayout = {
  backgroundHeight: { xs: 238, sm: 270 },
  containerBorderRadius: { xs: 0, sm: 0 },
  containerPadding: { ...mainPageGutterX, sm: 1.2 },
  greetingFontSize: { xs: 15, sm: 17 },
  greetingPaddingLeft: { xs: 4.4, sm: 3.6 },
  greetingSpacing: 1.4,
  overlayOpacity: 0.5,
  overlayWidth: "55%",
  subtitleFontSize: { xs: 12, sm: 13 },
  // 「暮记」字标（单色遮罩图，按主题填渐变色）的高度与宽高比。
  titleLogoAspectRatio: "433 / 200",
  titleLogoHeight: { xs: 40, sm: 47 },
  // 字标右上角的小爪印（px / 角度）。
  titlePawGap: "4px",
  titlePawOffsetTop: "2px",
  titlePawOpacity: 0.85,
  titlePawRotate: 20,
  titlePawSize: { xs: 18, sm: 21 },
  // 字标相对欢迎区的微调位置（px），不影响问候语排版。
  titleOffsetLeft: 8,
  titleOffsetTop: 12,
  welcomeHeight: { xs: 178, sm: 205 },
  welcomeMaxWidth: { xs: "62%", sm: "64%" },
  welcomePaddingLeft: { xs: 2.2, sm: 2.8 },
  welcomePaddingRight: { xs: 0.5, sm: 0.8 },
  welcomePaddingTop: { xs: 2.8, sm: 3.2 },
} as const;

// 首页与首页骨架共用的全屏页面框，保证两者边距一致。
export const dashboardContentFrameSx = {
  background: "var(--user-theme-page-bg)",
  border: 0,
  borderRadius: dashboardHeroLayout.containerBorderRadius,
  boxShadow: "none",
  mb: bottomNavigationLayout.shellPaddingBottomOffset,
  minHeight: "100dvh",
  ...mainPageFullBleedSx,
  // AppShell Container 的 py: 4，此处用负 margin 抵消使首页内容从顶部开始。
  mt: -4,
  overflow: "hidden",
  px: dashboardHeroLayout.containerPadding,
  pb: bottomNavigationLayout.dashboardContentPaddingBottom,
  pt: dashboardHeroLayout.containerPadding,
  position: "relative",
};
