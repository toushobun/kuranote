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
  opacity: number;
  dragging: boolean;
};

function isAtScrollTop(target: Element, paper: HTMLElement) {
  for (let node: Element | null = target; node; node = node.parentElement) {
    const style = window.getComputedStyle(node);
    if (
      /^(auto|scroll|overlay)$/.test(style.overflowY || style.overflow) &&
      node.scrollTop > 0
    ) {
      return false;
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
    if (!root) return;
    const drawerRoot = root;

    let gesture: Gesture | null = null;
    let pointerId: number | null = null;
    let releaseFrame = 0;
    let reboundTimer = 0;
    let suppressClick = false;

    function rebound(current: Gesture) {
      if (!latest.current.open || !current.paper.isConnected) return;
      const { paper, backdrop, opacity } = current;
      const duration = window.matchMedia?.("(prefers-reduced-motion: reduce)")
        .matches
        ? 0
        : sheetReboundDuration;
      const easing = `${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
      paper.style.transition = `transform ${easing}`;
      paper.style.transform = "none";
      if (backdrop) {
        backdrop.style.transition = `opacity ${easing}`;
        backdrop.style.opacity = String(opacity);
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
      const backdrop = drawerRoot.querySelector<HTMLElement>(
        ":scope > .MuiBackdrop-root",
      );
      gesture = {
        paper,
        backdrop,
        target,
        header,
        start,
        samples: [start],
        height: paper.getBoundingClientRect().height,
        opacity: backdrop
          ? Number(window.getComputedStyle(backdrop).opacity || 1)
          : 1,
        dragging: false,
      };
    }

    function move(next: Point, event: Event) {
      const current = gesture;
      if (!current || !latest.current.open) return;
      const distance = next.y - current.start.y;
      if (!current.dragging) {
        if (
          Math.abs(next.x - current.start.x) >= sheetDragThreshold &&
          Math.abs(next.x - current.start.x) >= Math.abs(distance)
        ) {
          gesture = null;
          return;
        }
        if (Math.abs(distance) < sheetDragThreshold) return;
        if (
          (!current.header &&
            (distance <= 0 || !isAtScrollTop(current.target, current.paper))) ||
          !event.cancelable
        ) {
          gesture = null;
          return;
        }
        current.dragging = true;
        suppressClick = true;
      }
      if (!event.cancelable) {
        gesture = null;
        rebound(current);
        return;
      }
      event.preventDefault();
      current.samples = current.samples.filter(
        (sample) => next.time - sample.time <= sheetVelocityWindow,
      );
      current.samples.push(next);
      const offset = getSheetDragOffset(
        current.header ? distance : Math.max(0, distance),
      );
      current.paper.style.transition = "none";
      current.paper.style.transform = `translateY(${Math.min(
        offset,
        current.height || Infinity,
      )}px)`;
      if (current.backdrop) {
        current.backdrop.style.transition = "none";
        current.backdrop.style.opacity = String(
          current.opacity *
            (1 - Math.min(1, Math.max(0, offset) / (current.height || 1))),
        );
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
      finish(
        touch ? point(touch.clientX, touch.clientY, event.timeStamp) : undefined,
      );
    }

    function cancelTouch() {
      finish();
    }

    function cancelPointer(event: PointerEvent) {
      if (event.pointerId !== pointerId || event.pointerType === "touch")
        return;
      pointerId = null;
      finish();
    }

    function pointerDown(event: PointerEvent) {
      if (event.pointerType === "touch" || event.button !== 0) return;
      begin(event.target, point(event.clientX, event.clientY, event.timeStamp));
      if (gesture) pointerId = event.pointerId;
    }

    function pointerMove(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      move(point(event.clientX, event.clientY, event.timeStamp), event);
      if (
        gesture?.dragging &&
        !drawerRoot.hasPointerCapture?.(event.pointerId)
      ) {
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
  }, [root]);

  return setRoot;
}
