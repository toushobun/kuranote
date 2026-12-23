import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import {
  mainPageFullBleedSx,
  mainPageGutterX,
} from "templates/layout/mainPageGutter";
import { statusBarBlurClearance } from "theme/statusBarBlur";
import { designTokens } from "theme/theme";

// 页面顶部内边距；顶部一排吸顶时也停在这个位置。
// App 模式下标题「小票明细」避开状态栏下方的模糊区域。
export const transactionPagePaddingTop = {
  xs: `max(${designTokens.spacing.page.mobile * 8}px, ${statusBarBlurClearance})`,
  sm: `${designTokens.spacing.page.desktop * 8}px`,
};

export const transactionPageFrameSx = {
  // 页面颜色由文档画布绘制，避免顶部安全区与列表形成接缝。
  mb: bottomNavigationLayout.shellPaddingBottomOffset,
  minHeight: "100dvh",
  // AppShell Container 的 py: 4，此处用负 margin 抵消使明细页内容从顶部开始。
  mt: -4,
  ...mainPageFullBleedSx,
  px: {
    ...mainPageGutterX,
    sm: designTokens.spacing.page.desktop,
  },
  pb: bottomNavigationLayout.shellPaddingBottom,
  pt: transactionPagePaddingTop,
};

export const transactionPageContentSx = {
  maxWidth: "900px",
  mx: "auto",
};
