"use client";

import { useCallback, useEffect } from "react";

const storageKeyPrefix = "kuranote:return-scroll:";

/**
 * 点链接离开页面前记下滚动位置，之后回到同一网址时恢复一次（像返回上一页）。
 * returnKey 是当前页面的网址；离开时用目标页「返回」会打开的网址记录。
 * 存在 sessionStorage，恢复后清除。
 */
export function useReturnScrollRestore(returnKey: string) {
  useEffect(() => {
    const storageKey = storageKeyPrefix + returnKey;
    const scrollY = readScrollY(storageKey);
    if (scrollY === null) return;
    removeItem(storageKey);
    // 等 Next.js 换页的滚到顶部之后再滚回去。
    const frame = globalThis.requestAnimationFrame(() =>
      globalThis.scrollTo?.({ top: scrollY }),
    );
    return () => globalThis.cancelAnimationFrame(frame);
    // 只在进入页面时恢复一次。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return useCallback((leavingReturnKey: string) => {
    try {
      globalThis.sessionStorage?.setItem(
        storageKeyPrefix + leavingReturnKey,
        String(globalThis.scrollY),
      );
    } catch {
      // 存储不可用（隐私模式等）时只是不恢复。
    }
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

function removeItem(storageKey: string) {
  try {
    globalThis.sessionStorage?.removeItem(storageKey);
  } catch {
    // 同上。
  }
}
