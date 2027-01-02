import { mainPageGutterInsetSx } from "templates/layout/mainPageGutter";
import { statusBarBlurClearance } from "theme/statusBarBlur";
import { designTokens } from "theme/theme";

// 统计页与统计页骨架共用的内容区，保证两者边距与间距一致。
export const statisticsPageContentSpacing = 2;

export const statisticsPageContentSx = {
  ...mainPageGutterInsetSx,
  px: {
    xs: 0,
    sm: designTokens.spacing.page.desktop,
  },
  // 手机上抵消 AppShell 主区域的上边距，只避开 App 模式状态栏下的模糊带（同明细页）。
  mt: { xs: -4, sm: 0 },
  pb: {
    xs: designTokens.spacing.page.mobile,
    sm: designTokens.spacing.page.desktop,
  },
  pt: {
    xs: `max(${designTokens.spacing.page.mobile * 8}px, ${statusBarBlurClearance})`,
    sm: designTokens.spacing.page.desktop,
  },
};
