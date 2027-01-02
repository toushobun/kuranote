import { designTokens } from "theme/theme";

/** 「我的」等设置列表卡片：极简质感，细边框、不加阴影（#269）。列表与加载骨架共用。 */
export const settingsEntryCardSx = {
  borderRadius: `${designTokens.radius.md}px`,
  boxShadow: "none",
  overflow: "hidden",
  p: 0,
} as const;
