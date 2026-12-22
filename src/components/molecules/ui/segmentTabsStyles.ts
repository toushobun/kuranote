import { designTokens } from "theme/theme";

/** 胶囊形分段切换样式（统计页「分类 | 商家」、收支切换共用）。 */
export const pillSegmentTabsSx = {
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
