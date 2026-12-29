"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

/**
 * 只在浏览器里算的列表状态（搜索词、筛选）写进网址：点进下一页再返回（返回按钮带 returnTo、
 * 浏览器后退 / iPhone 右滑）时按网址恢复。
 * 用 history.replaceState 换网址，不重新读取服务端。初始值读当前网址，
 * 不用服务端传来的参数：浏览器后退时那份可能是换网址前的旧值（#1431）。
 */
export function useUrlQueryParam(name: string, defaultValue = "") {
  const initialValue = useSearchParams()?.get(name) ?? defaultValue;
  const [value, setValue] = useState(initialValue);

  function change(nextValue: string) {
    setValue(nextValue);
    const url = new URL(globalThis.location.href);
    if (nextValue === defaultValue) url.searchParams.delete(name);
    else url.searchParams.set(name, nextValue);
    globalThis.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }

  return [value, change] as const;
}
