import { keyframes } from "@mui/material/styles";

import { reducedMotionQuery } from "utils/prefersReducedMotion";

const pop = keyframes`
  0% { opacity: 0; transform: scale(0.72); }
  60% { opacity: 1; transform: scale(1.06); }
  100% { transform: scale(1); }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const twinkle = keyframes`
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(1.5); }
`;

const flip = keyframes`
  0%, 100% { transform: scaleX(1); }
  50% { transform: scaleX(-1); }
`;

const beat = keyframes`
  0%, 100% { transform: scale(1); }
  30% { transform: scale(1.25); }
  60% { transform: scale(0.95); }
`;

const draw = keyframes`
  from { stroke-dashoffset: 60; }
  to { stroke-dashoffset: 0; }
`;

const springEasing = "cubic-bezier(0.34, 1.56, 0.64, 1)";

/**
 * 庆祝画面主角（插画）进场：弹出放大再回到原尺寸。
 * 系统开启「减弱动态效果」时只淡入。
 */
export const celebrationPopInSx = {
  animation: `${pop} 500ms ${springEasing} both`,
  [`@media ${reducedMotionQuery}`]: {
    animation: `${fadeIn} 150ms ease-out both`,
  },
};

/** 插画里各零件的动效（跟在进场之后）。减弱动态效果时不动。 */
export const celebrationPartSx = {
  twinkle: (delay: number) => ({
    animation: `${twinkle} 700ms ease-in-out ${delay}ms 2`,
    transformBox: "fill-box",
    transformOrigin: "center",
  }),
  flip: {
    animation: `${flip} 600ms ease-in-out 450ms`,
    transformBox: "fill-box",
    transformOrigin: "center",
  },
  beat: {
    animation: `${beat} 600ms ease-out 550ms`,
    transformBox: "fill-box",
    transformOrigin: "center",
  },
  /** 线条从头画出来（用于对勾，路径长度不超过 60）。 */
  draw: {
    animation: `${draw} 400ms ease-out 300ms both`,
    strokeDasharray: 60,
  },
  reduced: {
    [`@media ${reducedMotionQuery}`]: {
      "& *": { animation: "none !important" },
    },
  },
};
