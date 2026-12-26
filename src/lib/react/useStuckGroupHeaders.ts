import { useEffect, type RefObject } from "react";

export const groupHeaderAttribute = "data-group-header";
const stuckAttribute = "data-stuck";

/**
 * 给正在吸顶的展开分组标题加上 data-stuck，样式据此盖住标题上方的状态栏一带。
 * CSS 无法判断 sticky 元素是否已贴顶，所以在滚动时按位置计算。
 */
export function useStuckGroupHeaders(
  containerRef: RefObject<HTMLElement | null>,
  expandedGroupKey: string,
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      for (const header of container.querySelectorAll<HTMLElement>(
        `[${groupHeaderAttribute}]`,
      )) {
        header.toggleAttribute(stuckAttribute, isHeaderStuck(header));
      }
    };
    const scheduleUpdate = () => {
      if (frame === 0) frame = globalThis.requestAnimationFrame(update);
    };

    update();
    globalThis.addEventListener("scroll", scheduleUpdate, { passive: true });
    globalThis.addEventListener("resize", scheduleUpdate);
    return () => {
      globalThis.removeEventListener("scroll", scheduleUpdate);
      globalThis.removeEventListener("resize", scheduleUpdate);
      if (frame !== 0) globalThis.cancelAnimationFrame(frame);
    };
  }, [containerRef, expandedGroupKey]);
}

function isHeaderStuck(header: HTMLElement) {
  // 标题本身或它直接包着的按钮标着展开。
  if (
    !header.matches('[aria-expanded="true"]') &&
    !header.querySelector(':scope > [aria-expanded="true"]')
  )
    return false;
  const group = header.parentElement;
  if (!group) return false;
  const stickyTop = readStickyTop(header);
  const groupRect = group.getBoundingClientRect();
  return (
    groupRect.top < stickyTop &&
    groupRect.bottom > stickyTop + header.offsetHeight
  );
}

/** 读取吸顶标题停靠的位置（px）；读不到时按 0 处理。 */
export function readStickyTop(header: HTMLElement) {
  const top = Number.parseFloat(globalThis.getComputedStyle(header).top);
  return Number.isFinite(top) ? top : 0;
}
