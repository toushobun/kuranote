import { mainPageGutterInsetSx } from "templates/layout/mainPageGutter";
import { designTokens } from "theme/theme";

// 统计页与统计页骨架共用的内容区，保证两者边距与间距一致。
export const statisticsPageContentSpacing = 2;

export const statisticsPageContentSx = {
  ...mainPageGutterInsetSx,
  px: {
    xs: 0,
    sm: designTokens.spacing.page.desktop,
  },
  py: {
    xs: designTokens.spacing.page.mobile,
    sm: designTokens.spacing.page.desktop,
  },
};
