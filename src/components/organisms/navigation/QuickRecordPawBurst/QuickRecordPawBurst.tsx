"use client";

import PetsIcon from "@mui/icons-material/Pets";
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";

import {
  beforeNavigationRevealCommitSelector,
  duringNavigationRevealSelector,
  quickRecordPawBurstLayerName,
} from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { designTokens } from "theme/theme";

const burst = designTokens.motion.quickRecordPawBurst;
// 展开前画面可能停住等新页面（最多 maxWait），这段时间爪印暂停，移除时要把它算进去。
export const quickRecordPawBurstRemoveAfter =
  burst.duration + designTokens.motion.navigationPush.maxWait;
const pawSize = 14;
// 爪印朝上方扇形散开（从左上到右上，单位：度，0 度朝右、-90 度朝上）。
const spreadFrom = -165;
const spreadTo = -15;

// 记一笔显出来之前就淡掉。
const fly = keyframes`
  0% { transform: translate(0, 0) scale(0.4) rotate(0deg); opacity: 1; }
  55% { opacity: 1; }
  100% { transform: translate(var(--paw-dx), var(--paw-dy)) scale(1) rotate(var(--paw-rotate)); opacity: 0; }
`;

/** 第 index 个爪印飞向的位移与旋转角。 */
export function quickRecordPawOffset(index: number) {
  const step = (spreadTo - spreadFrom) / (burst.count - 1);
  const angle = ((spreadFrom + step * index) * Math.PI) / 180;
  return {
    dx: Math.round(Math.cos(angle) * burst.distance),
    dy: Math.round(Math.sin(angle) * burst.distance),
    // 左边的往左歪、右边的往右歪。
    rotate: Math.round((index - (burst.count - 1) / 2) * 12),
  };
}

/**
 * 点「记一笔」时从记账猫咪迸出的一圈主题色小爪印（#1477）。
 * 圆形展开期间单独成层飞在圆上面，记一笔显出来之前淡掉；飞完调用 onDone。
 */
export function QuickRecordPawBurst({ onDone }: { onDone: () => void }) {
  // 父组件每次渲染传进来的 onDone 可能是新函数，计时只在出现时开始一次。
  const onDoneRef = useRef(onDone);
  useLayoutEffect(() => {
    onDoneRef.current = onDone;
  });
  useEffect(() => {
    const timer = window.setTimeout(
      () => onDoneRef.current(),
      quickRecordPawBurstRemoveAfter,
    );
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <Box
      aria-hidden="true"
      component="span"
      data-testid="quick-record-paw-burst"
      sx={{
        bottom: 28,
        height: pawSize,
        left: "50%",
        marginLeft: `${-pawSize / 2}px`,
        pointerEvents: "none",
        position: "absolute",
        width: pawSize,
        [duringNavigationRevealSelector]: {
          viewTransitionName: quickRecordPawBurstLayerName,
        },
        [`${beforeNavigationRevealCommitSelector} > *`]: {
          animationPlayState: "paused",
        },
        "@media (prefers-reduced-motion: reduce)": { display: "none" },
      }}
    >
      {Array.from({ length: burst.count }, (_, index) => {
        const { dx, dy, rotate } = quickRecordPawOffset(index);
        return (
          <PetsIcon
            key={index}
            style={
              {
                "--paw-dx": `${dx}px`,
                "--paw-dy": `${dy}px`,
                "--paw-rotate": `${rotate}deg`,
              } as CSSProperties
            }
            sx={{
              animation: `${fly} ${burst.duration}ms ease-out forwards`,
              color: "var(--user-theme-bottom-nav-active)",
              fontSize: pawSize,
              left: 0,
              position: "absolute",
              top: 0,
            }}
          />
        );
      })}
    </Box>
  );
}
