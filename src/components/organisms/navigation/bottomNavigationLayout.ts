import { appZIndex } from "theme/zIndex";

const bottomNavigationReservePx = 90;
// 通用页面需要避开固定底部导航栏、向上溢出的中央记账图标与 iPhone home indicator。
const shellPaddingBottom = `calc(${bottomNavigationReservePx}px + env(safe-area-inset-bottom))`;
// 多条错误提示同时显示时，每条提示条向上错开的间距。
const stackedFeedbackGapPx = 88;

export const bottomNavigationLayout = {
  // 底部导航主体约 64px，中央快速记账图标会向上溢出，因此首页内容区额外预留空间。
  dashboardContentPaddingBottom: {
    xs: "calc(96px + env(safe-area-inset-bottom))",
    sm: "calc(104px + env(safe-area-inset-bottom))",
  },
  // 操作反馈提示条距底部的位置，避开底部导航栏。
  feedbackBottomOffset: `calc(${shellPaddingBottom} + 8px)`,
  // 高于 MUI Menu / Popover 默认层级，低于 Dialog / Modal。
  navigationZIndex: appZIndex.bottomNavigation,
  safeAreaPaddingBottom: "env(safe-area-inset-bottom)",
  shellPaddingBottom,
  shellPaddingBottomOffset: `calc(-${bottomNavigationReservePx}px - env(safe-area-inset-bottom))`,
} as const;

// 服务端就要盖住底部导航的全屏层（如记一笔的加载骨架）带上这个属性，AppShell 据此把 main 抬到底部导航之上。
// main 自身是层叠上下文，里面的 fixed 元素无论 z-index 多高都盖不住同级的底部导航。
export const coverBottomNavigationAttribute = "data-cover-bottom-navigation";

// 第 index 条（从 0 开始）叠放提示条距底部的位置。
export function stackedFeedbackBottomOffset(index: number): string {
  return `calc(${bottomNavigationLayout.feedbackBottomOffset} + ${index * stackedFeedbackGapPx}px)`;
}
