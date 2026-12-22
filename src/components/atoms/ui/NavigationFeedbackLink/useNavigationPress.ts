import { useRef, useState } from "react";
import type { PointerEvent } from "react";

import { designTokens } from "theme/theme";

const { pressMoveThreshold } = designTokens.motion.navigationPush;

/**
 * 列表项按下即变淡；滑动超过阈值或手势被系统取消（开始滚动）时恢复。
 * 抬手先恢复，真正跳转时由调用方 `hold()` 保持到页面被替换，
 * 这样未保存守卫在捕获阶段拦下点击时不会一直停在变淡状态。
 */
export function useNavigationPress() {
  const [pressed, setPressed] = useState(false);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);

  function release() {
    start.current = null;
    setPressed(false);
  }

  return {
    pressed,
    hold: () => setPressed(true),
    release,
    handlers: {
      onPointerDown(event: PointerEvent) {
        if (event.button !== 0 || event.isPrimary === false) return;
        start.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
        };
        setPressed(true);
      },
      onPointerMove(event: PointerEvent) {
        const origin = start.current;
        if (!origin || origin.id !== event.pointerId) return;
        if (
          Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >
          pressMoveThreshold
        )
          release();
      },
      onPointerUp: release,
      onPointerCancel: release,
    },
  };
}
