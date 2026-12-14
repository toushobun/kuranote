import Box from "@mui/material/Box";
import type { ReactNode } from "react";

import { designTokens } from "theme/theme";

export const loadingFadeSx = {
  animation: `routeSkeletonFade ${designTokens.motion.skeletonFade}ms ease-out`,
  "@keyframes routeSkeletonFade": {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
  "@media (prefers-reduced-motion: reduce)": {
    animation: "none",
  },
} as const;

/** 路由骨架统一淡入，保留原有内容与无障碍状态。 */
export function LoadingFade({ children }: { children: ReactNode }) {
  return <Box sx={loadingFadeSx}>{children}</Box>;
}

// 路由直接复用外层，避免为加入一层 JSX 重排原有骨架内容。
export function renderLoadingFade(children: ReactNode) {
  return <LoadingFade>{children}</LoadingFade>;
}
