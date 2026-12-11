"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  getSheetDragOffset,
  getSheetDragVelocity,
  sheetDragThreshold,
  sheetReboundDuration,
  sheetVelocityWindow,
  shouldDismissSheet,
} from "./bottomSheetDrag";

type Point = { x: number; y: number; time: number };
type Gesture = {
  paper: HTMLElement;
  backdrop: HTMLElement | null;
  target: Element;
  header: boolean;
  start: Point;
  samples: Point[];
  height: number;
  dragging: boolean;
};

function isAtScrollTop(target: Element, paper: HTMLElement) {
  for (let node: Element | null = target; node; node = node.parentElement) {
    const style = window.getComputedStyle(node);
    if (
      /^(auto|scroll|overlay)$/.test(style.overflowY || style.overflow) &&
      (node.scrollHeight > node.clientHeight || node.scrollTop > 0)
    ) {
      return node.scrollTop <= 0;
    }
    if (node === paper) break;
  }
  return true;
}

function point(x: number, y: number, time: number): Point {
  return { x, y, time };
}

export function useBottomSheetDrag(open: boolean, onClose: () => void) {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const latest = useRef({ open, onClose });
  useLayoutEffect(() => {
    latest.current = { open, onClose };
  }, [open, onClose]);

  useEffect(() => {
    if (!root || !open) return;
    const drawerRoot = root;

    let gesture: Gesture | null = null;
    let pointerId: number | null = null;
    let releaseFrame = 0;
    let reboundTimer = 0;
    let suppressClick = false;

    function rebound(current: Gesture) {
      if (!latest.current.open || !current.paper.isConnected) return;
      const { paper, backdrop } = current;
      const motionQuery = "(prefers-reduced-motion: reduce)";
      const reducedMotion = window.matchMedia?.(motionQuery).matches;
      const duration = reducedMotion ? 0 : sheetReboundDuration;
      const easing = `${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
      paper.style.transition = `transform ${easing}`;
      paper.style.transform = "none";
      if (backdrop) {
        backdrop.style.transition = `opacity ${easing}`;
        backdrop.style.opacity = "1";
      }
      reboundTimer = window.setTimeout(() => {
        reboundTimer = 0;
        if (!latest.current.open) return;
        paper.style.removeProperty("transition");
        if (backdrop) backdrop.style.removeProperty("transition");
      }, duration);
    }

    function begin(target: EventTarget | null, start: Point) {
      suppressClick = false;
      gesture = null;
      if (
        !latest.current.open ||
        releaseFrame ||
        reboundTimer ||
        !(target instanceof Element)
      ) {
        return;
      }
      const paper = target.closest<HTMLElement>(".MuiDrawer-paper");
      if (!paper || paper.parentElement !== drawerRoot) return;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      const header = Boolean(target.closest("[data-bottom-sheet-drag-header]"));
      if (!header && !isAtScrollTop(target, paper)) return;
      const backdropSelector = ":scope > .MuiBackdrop-root";
      const backdrop = drawerRoot.querySelector<HTMLElement>(backdropSelector);
      gesture = {
        paper,
        backdrop,
        target,
        header,
        start,
        samples: [start],
        height: paper.getBoundingClientRect().height,
        dragging: false,
      };
    }

    function move(next: Point, event: Event) {
      const current = gesture;
      if (!current || !latest.current.open) return;
      const distance = next.y - current.start.y;
      current.samples = current.samples.filter(
        (sample) => next.time - sample.time <= sheetVelocityWindow,
      );
      current.samples.push(next);
      if (!current.dragging) {
        const horizontalDistance = Math.abs(next.x - current.start.x);
        if (
          horizontalDistance > 0 &&
          horizontalDistance >= Math.abs(distance)
        ) {
          if (horizontalDistance >= sheetDragThreshold) gesture = null;
          return;
        }
        if (!current.header) {
          if (distance === 0) return;
          if (distance < 0 || !isAtScrollTop(current.target, current.paper)) {
            gesture = null;
            return;
          }
          // iOS 必须在第一次向下移动时阻止原生滚动，不能等到起拖阈值。
          if (event.cancelable && event.type === "touchmove") {
            event.preventDefault();
          }
        }
        if (!event.cancelable) {
          gesture = null;
          return;
        }
        if (Math.abs(distance) < sheetDragThreshold) return;
        current.dragging = true;
        suppressClick = true;
      }
      if (!event.cancelable) {
        gesture = null;
        rebound(current);
        return;
      }
      event.preventDefault();
      const offset = getSheetDragOffset(
        current.header ? distance : Math.max(0, distance),
      );
      current.paper.style.transition = "none";
      const position = Math.min(offset, current.height || Infinity);
      // MUI Slide 仅对 translate(x, y) 保留手势位移并继续退出动画。
      current.paper.style.transform = `translate(0px, ${position}px)`;
      if (current.backdrop) {
        current.backdrop.style.transition = "none";
        const height = current.height || 1;
        const progress = Math.min(1, Math.max(0, offset) / height);
        current.backdrop.style.opacity = String(1 - progress);
      }
    }

    function finish(next?: Point) {
      const current = gesture;
      gesture = null;
      if (!current?.dragging || !latest.current.open) return;
      if (
        next &&
        shouldDismissSheet(
          next.y - current.start.y,
          current.height,
          getSheetDragVelocity(current.samples, next.y, next.time),
        )
      ) {
        // 保留当前 transform，交给 MUI Slide 从当前位置继续退出。
        // 若守卫没有关闭抽屉，则下一帧恢复原位。
        latest.current.onClose();
        releaseFrame = window.requestAnimationFrame(() => {
          releaseFrame = 0;
          if (latest.current.open) rebound(current);
        });
      } else {
        rebound(current);
      }
    }

    function touchStart(event: TouchEvent) {
      if (event.touches.length !== 1) {
        finish();
        return;
      }
      const touch = event.touches[0];
      begin(event.target, point(touch.clientX, touch.clientY, event.timeStamp));
    }

    function touchMove(event: TouchEvent) {
      if (event.touches.length !== 1) {
        finish();
        return;
      }
      const touch = event.touches[0];
      move(point(touch.clientX, touch.clientY, event.timeStamp), event);
    }

    function touchEnd(event: TouchEvent) {
      const touch = event.changedTouches[0];
      if (gesture?.dragging && event.cancelable) event.preventDefault();
      if (touch) finish(point(touch.clientX, touch.clientY, event.timeStamp));
      else finish();
    }

    function cancelTouch() {
      finish();
    }

    function cancelPointer(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      if (event.pointerId !== pointerId) return;
      if (event.type === "lostpointercapture" && event.target !== drawerRoot) {
        return;
      }
      pointerId = null;
      finish();
    }

    function pointerDown(event: PointerEvent) {
      if (event.pointerType === "touch" || event.button !== 0) return;
      if (pointerId !== null && gesture) return;
      begin(event.target, point(event.clientX, event.clientY, event.timeStamp));
      pointerId = gesture ? event.pointerId : null;
    }

    function pointerMove(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      move(point(event.clientX, event.clientY, event.timeStamp), event);
      const captured = drawerRoot.hasPointerCapture?.(event.pointerId);
      if (gesture?.dragging && !captured) {
        drawerRoot.setPointerCapture?.(event.pointerId);
      }
    }

    function pointerUp(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      finish(point(event.clientX, event.clientY, event.timeStamp));
    }

    function click(event: MouseEvent) {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }

    root.addEventListener("touchstart", touchStart, { passive: true });
    root.addEventListener("touchmove", touchMove, { passive: false });
    root.addEventListener("touchend", touchEnd, { passive: false });
    root.addEventListener("touchcancel", cancelTouch);
    root.addEventListener("pointerdown", pointerDown);
    root.addEventListener("pointermove", pointerMove);
    root.addEventListener("pointerup", pointerUp);
    root.addEventListener("pointercancel", cancelPointer);
    root.addEventListener("lostpointercapture", cancelPointer);
    root.addEventListener("click", click, true);
    return () => {
      root.removeEventListener("touchstart", touchStart);
      root.removeEventListener("touchmove", touchMove);
      root.removeEventListener("touchend", touchEnd);
      root.removeEventListener("touchcancel", cancelTouch);
      root.removeEventListener("pointerdown", pointerDown);
      root.removeEventListener("pointermove", pointerMove);
      root.removeEventListener("pointerup", pointerUp);
      root.removeEventListener("pointercancel", cancelPointer);
      root.removeEventListener("lostpointercapture", cancelPointer);
      root.removeEventListener("click", click, true);
      window.cancelAnimationFrame(releaseFrame);
      window.clearTimeout(reboundTimer);
    };
  }, [root, open]);

  return setRoot;
}
