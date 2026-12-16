"use client";

import { useLayoutEffect } from "react";

const bodyStyleProperties = [
  "position",
  "top",
  "left",
  "right",
  "width",
] as const;

function createDocumentScrollLock() {
  const body = document.body;
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const originalStyles = bodyStyleProperties.map((property) => ({
    property,
    value: body.style.getPropertyValue(property),
    priority: body.style.getPropertyPriority(property),
  }));

  // MUI Dialog 的 ModalManager 负责 overflow 和滚动条补偿。
  // 这里只固定 body，避免覆盖 ModalManager 的样式恢复。
  body.style.setProperty("position", "fixed");
  body.style.setProperty("top", `-${scrollY}px`);
  body.style.setProperty("left", "0px");
  body.style.setProperty("right", "0px");
  body.style.setProperty("width", "100%");

  return {
    count: 0,
    restore() {
      for (const { property, value, priority } of originalStyles) {
        if (value) {
          body.style.setProperty(property, value, priority);
        } else {
          body.style.removeProperty(property);
        }
      }
      window.scrollTo({
        left: scrollX,
        top: scrollY,
        behavior: "instant",
      });
    },
  };
}

// 多层全屏层共享首次打开前的位置，最后一层关闭后才恢复页面。
let activeLock: ReturnType<typeof createDocumentScrollLock> | undefined;

export function useLockDocumentScroll(open: boolean) {
  useLayoutEffect(() => {
    if (!open) return;

    const lock = (activeLock ??= createDocumentScrollLock());
    lock.count += 1;

    return () => {
      lock.count -= 1;
      if (lock.count === 0) {
        lock.restore();
        activeLock = undefined;
      }
    };
  }, [open]);
}
