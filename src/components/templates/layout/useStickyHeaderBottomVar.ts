"use client";

import { useLayoutEffect, type RefObject } from "react";

/**
 * 把固定置顶的一排的下缘位置（停靠位置 + 高度，px）写进 CSS 变量，
 * 让下面吸顶的分组标题停在它下面。明细页、「我的」子页面共用。
 */
export function useStickyHeaderBottomVar(
  headerRef: RefObject<HTMLElement | null>,
  varName: string,
  findTarget: (header: HTMLElement) => HTMLElement | null,
) {
  useLayoutEffect(() => {
    const header = headerRef.current;
    const target = header ? findTarget(header) : null;
    if (!header || !target) return;

    const update = () => {
      const top = Number.parseFloat(globalThis.getComputedStyle(header).top);
      const offset = (Number.isFinite(top) ? top : 0) + header.offsetHeight;
      target.style.setProperty(varName, `${offset}px`);
    };

    update();
    // 选择模式切换等会改变这一排的高度；不支持 ResizeObserver 的环境只在窗口尺寸变化时更新。
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(header);
    globalThis.addEventListener("resize", update);
    return () => {
      observer?.disconnect();
      globalThis.removeEventListener("resize", update);
      target.style.removeProperty(varName);
    };
    // findTarget 只在挂载时使用。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headerRef, varName]);
}
