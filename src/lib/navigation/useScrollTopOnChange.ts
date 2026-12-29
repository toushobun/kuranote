"use client";

import { useEffect, useRef } from "react";

/**
 * 列表整块换成新结果（输入搜索词、切换筛选）后滚回页面顶部。
 * 顶部一排（标题、搜索框）固定在页面上：往下滚过之后再搜索，留着原来的滚动位置
 * 会让前面几条结果藏在搜索框下面。进入页面时（恢复滚动位置）不滚。
 */
export function useScrollTopOnChange(value: unknown) {
  const previousValue = useRef(value);

  useEffect(() => {
    if (Object.is(previousValue.current, value)) return;
    previousValue.current = value;
    if (globalThis.scrollY > 0) {
      globalThis.scrollTo?.({ left: 0, top: 0, behavior: "instant" });
    }
  }, [value]);
}
