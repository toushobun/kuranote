"use client";

import { useMemo, useSyncExternalStore } from "react";

const storageKeyPrefix = "kuranote:merchant-groups-expanded:";
const emptyValue = "[]";
const listeners = new Set<() => void>();
// sessionStorage 不可用（隐私模式等）时退回内存，至少本次浏览能展开收起。
const memoryFallback = new Map<string, string>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readValue(storageKey: string) {
  try {
    const storage = globalThis.sessionStorage;
    if (storage) return storage.getItem(storageKey) ?? emptyValue;
  } catch {
    // 读不到时用内存里的值。
  }
  return memoryFallback.get(storageKey) ?? emptyValue;
}

function writeValue(storageKey: string, value: string) {
  try {
    globalThis.sessionStorage.setItem(storageKey, value);
  } catch {
    // 写不进时只保留在内存。
    memoryFallback.set(storageKey, value);
  }
  for (const listener of listeners) listener();
}

function parseIds(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

/**
 * 商家管理页展开了哪些分组。存在 sessionStorage（按账本区分），
 * 从编辑页保存返回时保持原来的展开状态；服务端渲染时都收起。
 */
export function useMerchantGroupExpansion(ledgerId: string) {
  const storageKey = `${storageKeyPrefix}${ledgerId}`;
  const value = useSyncExternalStore(
    subscribe,
    () => readValue(storageKey),
    () => emptyValue,
  );
  const expandedIds = useMemo(
    () => new Set(parseIds(value)) as ReadonlySet<string>,
    [value],
  );

  function toggle(groupId: string) {
    const next = new Set(expandedIds);
    if (next.has(groupId)) next.delete(groupId);
    else next.add(groupId);
    writeValue(storageKey, JSON.stringify([...next]));
  }

  return { expandedIds, toggle };
}
