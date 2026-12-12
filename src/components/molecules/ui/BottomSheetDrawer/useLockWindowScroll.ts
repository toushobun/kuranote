"use client";

import { useLayoutEffect } from "react";

function createScrollLock() {
  const scrollY = window.scrollY;
  const visualViewport = window.visualViewport;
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
    },
  };
}

// 多层抽屉共享首次打开前的位置，避免不同的监听器反复互相纠正。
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
