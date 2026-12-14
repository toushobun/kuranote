import { useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";

import { designTokens } from "theme/theme";

const { touchDelay, release, moveThreshold } =
  designTokens.motion.navigationTap;

export function useNavigationTap() {
  const [pressed, setPressed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    cancelled: boolean;
  } | null>(null);

  function clearTimer() {
    window.clearTimeout(timer.current);
  }

  function cancelPress() {
    clearTimer();
    if (pointer.current) pointer.current.cancelled = true;
    setPressed(false);
  }

  function releasePress() {
    clearTimer();
    setPressed(true);
    // 只保留短暂的本地反馈，实际导航中的状态由 useLinkStatus 接管。
    // 守卫在捕获阶段取消点击时，也能自动恢复。
    timer.current = window.setTimeout(() => setPressed(false), release);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return {
    pressed,
    handlers: {
      onPointerDown(event: PointerEvent) {
        if (event.button !== 0 || event.isPrimary === false) return;
        clearTimer();
        pointer.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          cancelled: false,
        };
        // 与 MUI 触摸波纹一样，先给滚动手势短暂的识别窗口。
        if (event.pointerType === "touch") {
          setPressed(false);
          timer.current = window.setTimeout(() => setPressed(true), touchDelay);
        } else {
          setPressed(true);
        }
      },
      onPointerMove(event: PointerEvent) {
        const start = pointer.current;
        if (!start || start.id !== event.pointerId || start.cancelled) return;
        if (
          Math.hypot(event.clientX - start.x, event.clientY - start.y) >
          moveThreshold
        ) {
          cancelPress();
        }
      },
      onPointerUp(event: PointerEvent) {
        const start = pointer.current;
        if (!start || start.id !== event.pointerId) return;
        if (!start.cancelled) releasePress();
        pointer.current = null;
      },
      onPointerCancel: cancelPress,
      onPointerLeave() {
        // 触屏正常抬手也会触发 pointerleave，不应清除刚完成的点击反馈。
        if (pointer.current) cancelPress();
      },
      onClick(event: MouseEvent) {
        // 键盘或辅助技术触发的点击没有 pointerup。
        if (event.detail === 0 && !event.defaultPrevented) releasePress();
      },
    },
  };
}
