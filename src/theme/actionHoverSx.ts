import { designTokens } from "theme/theme";

export const actionHoverInteractionSx = {
  "&:focus-visible": {
    backgroundColor: "action.hover",
  },
  "@media (hover: hover)": {
    "&:hover": {
      backgroundColor: "action.hover",
    },
  },
} as const;

const rowStateLayer = (opacity: number) =>
  `color-mix(in srgb, ${designTokens.color.text.primary} ${opacity * 100}%, transparent)`;

/** 不跳转的行（展开 / 收起、选择）按下与悬停的颜色。 */
export const rowPressColors = {
  hover: rowStateLayer(designTokens.opacity.rowHover),
  pressed: rowStateLayer(designTokens.opacity.rowPressed),
} as const;

const rowPressTransition = {
  transition: `background-color ${designTokens.motion.navigationPush.pressRelease}ms ease-out`,
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
} as const;

/**
 * 不跳转的整行按钮：按下立刻上色、松手淡出，不用波纹。
 * 搭配 `disableRipple`，并让按钮本身盖满整行（贴到卡片边缘）。
 */
export const rowPressSx = {
  ...rowPressTransition,
  "&:focus-visible": { backgroundColor: rowPressColors.hover },
  "@media (hover: hover)": {
    "&:hover": { backgroundColor: rowPressColors.hover },
  },
  "&:active": { backgroundColor: rowPressColors.pressed, transition: "none" },
} as const;

/**
 * 按钮旁边还有独立操作（编辑、拖动）时，把颜色画在整行容器上：
 * 按下 / 悬停 `selector` 对应的子按钮时，整行（含操作区）一起上色。
 */
export function rowPressWithinSx(selector: string) {
  return {
    ...rowPressTransition,
    [`&:has(${selector}:focus-visible)`]: {
      backgroundColor: rowPressColors.hover,
    },
    "@media (hover: hover)": {
      [`&:has(${selector}:hover)`]: { backgroundColor: rowPressColors.hover },
    },
    [`&:has(${selector}:active)`]: {
      backgroundColor: rowPressColors.pressed,
      transition: "none",
    },
  } as const;
}
