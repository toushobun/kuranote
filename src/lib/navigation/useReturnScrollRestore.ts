"use client";

import { useCallback, useEffect } from "react";

const storageKeyPrefix = "kuranote:return-scroll:";

/**
 * 记住页面的滚动位置，离开后再回到同一网址时恢复（像返回上一页）。
 * - viewKey：当前显示内容对应的网址，滚动时随时记下。
 * - 进入页面时按 initialViewKey 恢复。
 * - 返回值 remember(returnKey)：点链接离开时，目标页「返回」打开的网址与当前不同，
 *   用它另记一份。
 * 存在 sessionStorage（关掉 App 后不保留）。
 */
export function useReturnScrollRestore(
  initialViewKey: string,
  viewKey: string = initialViewKey,
) {
  useEffect(() => {
    const scrollY = readScrollY(storageKeyPrefix + initialViewKey);
    if (scrollY === null) return;
    // 等 Next.js 换页的滚到顶部之后再滚回去。
    const frame = globalThis.requestAnimationFrame(() =>
      globalThis.scrollTo?.({ top: scrollY }),
    );
    return () => globalThis.cancelAnimationFrame(frame);
    // 只在进入页面时恢复一次。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let frame: number | null = null;
    const save = () => {
      if (frame !== null) return;
      frame = globalThis.requestAnimationFrame(() => {
        frame = null;
        writeScrollY(storageKeyPrefix + viewKey);
      });
    };
    globalThis.addEventListener("scroll", save, { passive: true });
    return () => {
      globalThis.removeEventListener("scroll", save);
      if (frame !== null) globalThis.cancelAnimationFrame(frame);
    };
  }, [viewKey]);

  return useCallback((returnKey: string) => {
    writeScrollY(storageKeyPrefix + returnKey);
  }, []);
}

function readScrollY(storageKey: string): number | null {
  try {
    const value = Number(globalThis.sessionStorage?.getItem(storageKey));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function writeScrollY(storageKey: string) {
  try {
    globalThis.sessionStorage?.setItem(storageKey, String(globalThis.scrollY));
  } catch {
    // 存储不可用（隐私模式等）时只是不恢复。
  }
}
