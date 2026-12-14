"use client";

import { useLayoutEffect } from "react";

function createScrollLock() {
  const scrollY = window.scrollY;
  const visualViewport = window.visualViewport;
  const rootStyle = document.documentElement.style;
  const overscroll = rootStyle.getPropertyValue("overscroll-behavior");
  const priority = rootStyle.getPropertyPriority("overscroll-behavior");
  // 只禁止文档回弹，不影响浮层内部的滚动或触摸手势。
  rootStyle.setProperty("overscroll-behavior", "none");
  const restore = () => {
    if (window.scrollY !== scrollY) {
      window.scrollTo({
        left: window.scrollX,
        top: scrollY,
        behavior: "instant",
      });
    }
  };

  window.addEventListener("scroll", restore);
  visualViewport?.addEventListener("resize", restore);
  return {
    count: 0,
    restore,
    dispose() {
      window.removeEventListener("scroll", restore);
      visualViewport?.removeEventListener("resize", restore);
      if (overscroll) {
        rootStyle.setProperty("overscroll-behavior", overscroll, priority);
      } else {
        rootStyle.removeProperty("overscroll-behavior");
      }
    },
  };
}

// 多层浮层共享首次打开前的位置和文档回弹设置，避免互相纠正或提前解锁。
let activeLock: ReturnType<typeof createScrollLock> | undefined;

export function useLockWindowScroll(open: boolean) {
  useLayoutEffect(() => {
    if (!open) return;

    const lock = (activeLock ??= createScrollLock());
    lock.count += 1;
    lock.restore();

    return () => {
      lock.count -= 1;
      if (lock.count === 0) {
        lock.dispose();
        activeLock = undefined;
      }
      lock.restore();
    };
  }, [open]);
}
