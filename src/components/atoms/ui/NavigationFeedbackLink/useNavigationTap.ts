import { useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";

import { designTokens } from "theme/theme";

const { touchDelay, moveThreshold } = designTokens.motion.navigationTap;

export function useNavigationTap(href: string) {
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
        // 捕获阶段的未保存守卫可能阻止 click 到达链接。
        // 抬手结束手势反馈，只有真正到达链接的有效 click 才锁定高亮。
        clearTimer();
        setPressed(false);
        pointer.current = null;
      },
      onPointerCancel: cancelPress,
      onPointerLeave() {
        // 触屏正常抬手后也会触发 pointerleave，不清除已确认的导航。
        if (pointer.current) cancelPress();
      },
      onClick(event: MouseEvent) {
        clearTimer();
        const current = new URL(window.location.href);
        const target = new URL(href, current);
        const navigates =
          !event.defaultPrevented &&
          event.button === 0 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey &&
          target.origin === current.origin &&
          (target.pathname !== current.pathname ||
            target.search !== current.search);

        // 正常导航保持高亮直到组件卸载，不依赖预读取状态或释放计时。
        setPressed(navigates);
      },
    },
  };
}
