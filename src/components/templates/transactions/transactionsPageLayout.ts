import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import {
  mainPageFullBleedSx,
  mainPageGutterX,
} from "templates/layout/mainPageGutter";
import { designTokens } from "theme/theme";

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
  pt: {
    xs: designTokens.spacing.page.mobile,
    sm: designTokens.spacing.page.desktop,
  },
};

export const transactionPageContentSx = {
  maxWidth: "900px",
  mx: "auto",
};
