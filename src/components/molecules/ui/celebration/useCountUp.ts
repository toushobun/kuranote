"use client";

import { useEffect, useState } from "react";

import { designTokens } from "theme/theme";
import { prefersReducedMotion } from "utils/prefersReducedMotion";

const { countUp, countUpDelay } = designTokens.motion.celebration;

/** 先快后慢的缓出曲线。 */
function easeOutCubic(progress: number) {
  return 1 - (1 - progress) ** 3;
}

/**
 * 庆祝画面的数字从 0 跳到最终值。
 * 系统开启「减弱动态效果」时直接显示最终值。
 */
export function useCountUp(target: number): number {
  const [reduced] = useState(prefersReducedMotion);
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const start = performance.now() + countUpDelay;
    // 用 performance.now() 计时，不依赖 requestAnimationFrame 传入的时间戳。
    const step = () => {
      const elapsed = performance.now() - start;
      const progress = Math.min(1, Math.max(0, elapsed / countUp));
      setValue(Math.round(target * easeOutCubic(progress)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [reduced, target]);

  return reduced ? target : value;
}
