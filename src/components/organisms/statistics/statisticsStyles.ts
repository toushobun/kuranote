import { designTokens } from "theme/theme";

/** 统计页标题（页面与加载骨架共用）。 */
export const statisticsTitleSx = {
  color: "var(--user-theme-balance-text)",
  fontSize: 28,
  fontWeight: 900,
};

/** 统计卡片的标题（每日 / 每月柱状图、环形图、概览卡）。 */
export const statisticsCardTitleSx = {
  color: "var(--user-theme-balance-text)",
  fontSize: 17,
  fontWeight: 900,
};

/** 概览卡的大金额（统计概览、商家消费详情）。 */
export const statisticsTotalAmountSx = {
  fontSize: { xs: 34, sm: 40 },
  fontWeight: 900,
  letterSpacing: "-0.01em",
  lineHeight: 1.2,
  mt: 0.5,
  overflowWrap: "anywhere",
};
