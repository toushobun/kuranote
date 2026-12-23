import { useEffect, useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";

import { designTokens } from "theme/theme";

const { longPressDelay, pressMoveThreshold } =
  designTokens.motion.navigationPush;

export type LongPressHandlers = {
  onContextMenu?: (event: MouseEvent) => void;
  onPointerCancel?: (event: PointerEvent) => void;
  onPointerDown?: (event: PointerEvent) => void;
  onPointerMove?: (event: PointerEvent) => void;
  onPointerUp?: (event: PointerEvent) => void;
};

/**
 * 长按（#1327）：按住不动一段时间后触发。手指移动超过阈值（开始滚动、横滑）或
 * 手势被系统取消时不触发。返回的 handlers 可以和其他按下手势的 handlers 合并使用；
 * 触发后紧接着的那次点击要由调用方用 consumeClick() 吞掉，避免长按后又进入链接。
 */
export function useLongPress(onLongPress: (() => void) | undefined) {
  const onLongPressRef = useRef(onLongPress);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    onLongPressRef.current = onLongPress;
  });

  function cancel() {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
    startRef.current = null;
  }

  useEffect(() => cancel, []);

  const handlers: LongPressHandlers = onLongPress
    ? {
        // 长按时不弹出系统菜单（Android 的长按菜单、电脑右键菜单）。
        onContextMenu(event) {
          event.preventDefault();
        },
        onPointerCancel: cancel,
        onPointerDown(event) {
          if (event.button !== 0 || event.isPrimary === false) return;
          cancel();
          firedRef.current = false;
          startRef.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
          };
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            startRef.current = null;
            firedRef.current = true;
            onLongPressRef.current?.();
          }, longPressDelay);
        },
        onPointerMove(event) {
          const origin = startRef.current;
          if (!origin || origin.id !== event.pointerId) return;
          if (
            Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >
            pressMoveThreshold
          ) {
            cancel();
          }
        },
        onPointerUp: cancel,
      }
    : {};

  return {
    handlers,
    /** 刚刚触发过长按时返回 true（并复位），调用方据此取消这次点击。 */
    consumeClick() {
      if (!firedRef.current) return false;
      firedRef.current = false;
      return true;
    },
  };
}

/** 把几组按下手势的 handlers 合并成一组，按顺序都调用。 */
export function mergePressHandlers(
  ...groups: LongPressHandlers[]
): LongPressHandlers {
  const merged: LongPressHandlers = {};
  for (const key of [
    "onContextMenu",
    "onPointerCancel",
    "onPointerDown",
    "onPointerMove",
    "onPointerUp",
  ] as const) {
    const callbacks = groups
      .map((group) => group[key])
      .filter((callback) => callback !== undefined);
    if (callbacks.length === 0) continue;
    merged[key] = ((event: never) => {
      for (const callback of callbacks) (callback as (e: never) => void)(event);
    }) as never;
  }
  return merged;
}
