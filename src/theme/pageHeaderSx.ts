import { designTokens } from "./theme";

/**
 * 页面顶栏（「我的」及各管理页）的共用样式：
 * 两侧是白色圆形按钮（返回 / 新增），标题小字居中（#269 界面美感改版）。
 */
export const pageHeaderRoundButtonSx = {
  bgcolor: "var(--user-theme-card-bg)",
  borderRadius: "50%",
  boxShadow: designTokens.shadow.headerButton,
  color: "text.primary",
  flexShrink: 0,
  height: 40,
  minWidth: 40,
  p: 0,
  width: 40,
  "@media (hover: hover)": {
    "&:hover": {
      bgcolor: "var(--user-theme-card-bg)",
      filter: "brightness(0.97)",
    },
  },
} as const;

export const pageHeaderTitleSx = {
  color: "var(--user-theme-balance-text)",
  fontSize: "1.0625rem",
  fontWeight: 600,
  letterSpacing: "0.02em",
  lineHeight: 1.3,
  textAlign: "center",
} as const;
