"use client";

import { useEffect, useRef, useState } from "react";
import type { DragEvent, MouseEvent, PointerEvent } from "react";

import { designTokens } from "theme/theme";

import {
  canStartSwipe,
  isSwipeIntent,
  shouldStayOpen,
  swipeLayout,
  swipeOpenDistance,
} from "./swipeGesture";

const { settle } = designTokens.motion.swipeActions;
const { pressMoveThreshold } = designTokens.motion.navigationPush;

/** 手势起点在这些元素里时不左滑（如拖动排序把手）。 */
export const swipeIgnoreAttribute = "data-swipe-ignore";

type Gesture = {
  base: number;
  mode: "pending" | "swipe" | "scroll";
  pointerId: number;
  pull: number;
  x: number;
  y: number;
};

// 同一时间只开一行：新的一行打开时收回上一行。
let closeOpenRow: (() => void) | null = null;

/**
 * 列表行左滑（#1387）：左滑露出按钮，拉满后继续拉按钮带阻力变宽，松手弹回。
 * 判定为左滑后锁住页面滚动；打开后点别处、上下滑或页面滚动都会收回。
 * 拖动过程直接改样式，不逐帧重新渲染。
 */
export function useSwipeActionRow(actionCount: number) {
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const openRef = useRef(false);
  const suppressClickRef = useRef(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<() => void>(() => {});
  // 登记给「同一时间只开一行」用的固定函数（每次渲染的 close 都是新的）。
  const [closeThisRow] = useState(() => () => closeRef.current());
  const openDistance = swipeOpenDistance(actionCount);

  function paint(pull: number, dragging: boolean) {
    const root = rootRef.current;
    const content = contentRef.current;
    const actions = actionsRef.current;
    if (!root || !content || !actions) return;
    const layout = swipeLayout(pull, openDistance);
    if (settleTimerRef.current !== null) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = null;
    root.dataset.swipeDragging = dragging ? "true" : "false";
    content.style.transform =
      layout.rowOffset === 0 ? "" : `translateX(${layout.rowOffset}px)`;
    actions.style.width = `${layout.actionsWidth}px`;
    if (layout.actionsWidth > 0 || dragging) {
      root.dataset.swipeRevealed = "true";
    }
    if (layout.stretched) root.dataset.swipeStretched = "true";
    if (dragging) return;
    // 松手后的动画结束再收尾：按钮回到行下面，完全收回时藏起按钮。
    settleTimerRef.current = setTimeout(() => {
      settleTimerRef.current = null;
      delete root.dataset.swipeStretched;
      if (layout.actionsWidth === 0) delete root.dataset.swipeRevealed;
    }, settle);
  }

  function setOpenState(next: boolean) {
    openRef.current = next;
    setOpen(next);
    if (next) {
      if (closeOpenRow !== closeThisRow) closeOpenRow?.();
      closeOpenRow = closeThisRow;
    } else if (closeOpenRow === closeThisRow) {
      closeOpenRow = null;
    }
  }

  function close() {
    if (!openRef.current) return;
    paint(0, false);
    setOpenState(false);
  }

  function finishGesture(gesture: Gesture) {
    gestureRef.current = null;
    if (gesture.mode !== "swipe") return;
    // 左滑后松手的那次点击不进入链接。
    suppressClickRef.current = true;
    setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
    const stay = shouldStayOpen(gesture.pull, openDistance);
    paint(stay ? -openDistance : 0, false);
    if (stay !== openRef.current) setOpenState(stay);
  }

  useEffect(() => {
    closeRef.current = close;
  });

  // 打开时：在这一行以外按下，或页面（含列表内滚动区）滚动，就收回。
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: globalThis.PointerEvent) {
      const root = rootRef.current;
      if (root && event.target instanceof Node && root.contains(event.target))
        return;
      close();
    }
    function handleScroll() {
      close();
    }
    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("scroll", handleScroll, {
      capture: true,
      passive: true,
    });
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("scroll", handleScroll, true);
    };
  });

  // 判定为左滑后阻止页面滚动。React 的 touchmove 是 passive，只能直接挂原生监听。
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    function handleTouchMove(event: TouchEvent) {
      const gesture = gestureRef.current;
      const touch = event.touches[0];
      if (!gesture || !touch) return;
      if (gesture.mode === "swipe") {
        event.preventDefault();
        return;
      }
      if (
        gesture.mode === "pending" &&
        isSwipeIntent({
          dx: touch.clientX - gesture.x,
          dy: touch.clientY - gesture.y,
          open: openRef.current,
        })
      ) {
        event.preventDefault();
      }
    }
    root.addEventListener("touchmove", handleTouchMove, { passive: false });
    return () => root.removeEventListener("touchmove", handleTouchMove);
  }, []);

  useEffect(
    () => () => {
      if (settleTimerRef.current !== null) clearTimeout(settleTimerRef.current);
      if (closeOpenRow === closeThisRow) closeOpenRow = null;
    },
    [closeThisRow],
  );

  const handlers = {
    onPointerDown(event: PointerEvent) {
      if (event.button !== 0 || event.isPrimary === false) return;
      const target = event.target;
      if (
        target instanceof Element &&
        (target.closest(`[${swipeIgnoreAttribute}]`) ||
          actionsRef.current?.contains(target))
      )
        return;
      if (!canStartSwipe(event.clientX)) return;
      const base = openRef.current ? -openDistance : 0;
      gestureRef.current = {
        base,
        mode: "pending",
        pointerId: event.pointerId,
        pull: base,
        x: event.clientX,
        y: event.clientY,
      };
    },
    onPointerMove(event: PointerEvent) {
      const gesture = gestureRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (gesture.mode === "pending") {
        if (Math.hypot(dx, dy) <= pressMoveThreshold) return;
        if (isSwipeIntent({ dx, dy, open: openRef.current })) {
          gesture.mode = "swipe";
          // 捕获指针：手指移出这一行也继续跟手（指针已失效时浏览器会报错，忽略）。
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // 忽略
          }
        } else {
          gesture.mode = "scroll";
          close();
        }
      }
      if (gesture.mode !== "swipe") return;
      gesture.pull = gesture.base + dx;
      paint(gesture.pull, true);
    },
    onPointerUp(event: PointerEvent) {
      const gesture = gestureRef.current;
      if (gesture && gesture.pointerId === event.pointerId)
        finishGesture(gesture);
    },
    onPointerCancel(event: PointerEvent) {
      const gesture = gestureRef.current;
      if (gesture && gesture.pointerId === event.pointerId)
        finishGesture(gesture);
    },
    // 电脑上用鼠标拖链接会变成拖拽链接，左滑就被取消了。
    onDragStart(event: DragEvent) {
      event.preventDefault();
    },
    onClickCapture(event: MouseEvent) {
      const target = event.target;
      if (target instanceof Node && actionsRef.current?.contains(target))
        return;
      // 左滑松手后紧接着的那次点击：什么都不做；行开着时点这一行：只收回。都不进入链接。
      if (!suppressClickRef.current && !openRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      if (!suppressClickRef.current) close();
    },
  };

  return { actionsRef, close, contentRef, handlers, open, rootRef };
}
