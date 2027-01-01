import { designTokens } from "theme/theme";

const size = designTokens.spacing.touchTarget;

/**
 * 行里小图标按钮的可点范围：图标大小不变，按钮本身至少 44×44，
 * 手指按在图标旁边也算按到按钮，不会落到整行上跳去别的页面。
 */
export const touchTargetSx = {
  flexShrink: 0,
  height: size,
  width: size,
} as const;
