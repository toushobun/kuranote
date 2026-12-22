import { designTokens } from "theme/theme";

/** 统计页「支出 | 收入」「分类 | 商家」共用的胶囊形切换样式。 */
export const statisticsSegmentTabsSx = {
  backgroundColor: "var(--user-theme-card-bg)",
  border: "1px solid var(--user-theme-card-border)",
  borderRadius: `${designTokens.radius.full}px`,
  "& .MuiToggleButton-root": {
    borderRadius: `${designTokens.radius.full}px`,
  },
  "& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover":
    {
      backgroundColor: "var(--user-theme-bottom-nav-active-bg)",
      boxShadow: "none",
      color: "var(--user-theme-action-text)",
    },
};

/** 统计页标题（页面与加载骨架共用）。 */
export const statisticsTitleSx = {
  color: "var(--user-theme-balance-text)",
  fontSize: 28,
  fontWeight: 900,
};
