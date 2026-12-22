"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

/**
 * 明细列表 / 搜索结果的浏览状态（#1279）：展开了哪些分组、点进记录前的滚动位置。
 * 存在 sessionStorage，按列表网址（含筛选、搜索词）区分，从记录页返回时恢复。
 */
export type TransactionListViewState = {
  expandedGroupIds: string[];
  /** 只在点进记录时记录，恢复一次后清除。 */
  scrollY?: number;
};

const storageKeyPrefix = "kuranote:transaction-list-view:";
// 保存结果等一次性参数不影响列表内容。
const ignoredParams = new Set(["result", "month"]);

export function useTransactionListViewState(groupBy: string) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const storageKey = useMemo(() => {
    if (!pathname) return null;
    const params = new URLSearchParams(searchParams?.toString());
    for (const name of ignoredParams) params.delete(name);
    params.sort();
    return `${storageKeyPrefix}${pathname}?${params.toString()}#${groupBy}`;
  }, [groupBy, pathname, searchParams]);

  const read = useCallback((): TransactionListViewState | null => {
    if (!storageKey) return null;
    try {
      const value: unknown = JSON.parse(
        globalThis.sessionStorage?.getItem(storageKey) ?? "null",
      );
      return isViewState(value) ? value : null;
    } catch {
      return null;
    }
  }, [storageKey]);

  const write = useCallback(
    (state: TransactionListViewState) => {
      if (!storageKey) return;
      try {
        globalThis.sessionStorage?.setItem(storageKey, JSON.stringify(state));
      } catch {
        // 存储不可用（隐私模式等）时只是不恢复，不影响列表。
      }
    },
    [storageKey],
  );

  return { read, write };
}

function isViewState(value: unknown): value is TransactionListViewState {
  if (!value || typeof value !== "object") return false;
  const state = value as Record<string, unknown>;
  return (
    Array.isArray(state.expandedGroupIds) &&
    state.expandedGroupIds.every((id) => typeof id === "string") &&
    (state.scrollY === undefined || typeof state.scrollY === "number")
  );
}
