/**
 * 页面顶栏（「我的」及各管理页）的共用样式：
 * 两侧是只有图标的按钮（返回 / 新增），40px 圆形点击范围，标题小字居中（#269 界面美感改版）。
 */
export const pageHeaderRoundButtonSx = {
  bgcolor: "transparent",
  borderRadius: "50%",
  color: "text.primary",
  flexShrink: 0,
  height: 40,
  minWidth: 40,
  p: 0,
  width: 40,
  "@media (hover: hover)": {
    "&:hover": {
      bgcolor: "action.hover",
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
