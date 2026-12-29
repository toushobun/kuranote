import { activityFilterTypes } from "internal/activityLog";

import type { ActivityLogFilters } from "./useActivityLog";

/**
 * 从操作记录点「查看记录」进入记录页前记下的浏览状态：筛选、展开的分组与日子、滚动位置。
 * 返回操作记录时恢复一次后清除。存在 sessionStorage（关掉 App 后不保留）。
 */
export type ActivityLogViewSnapshot = {
  days: string[];
  filters: ActivityLogFilters;
  scrollY: number;
  sections: string[];
};

const storageKey = "kuranote:activity-log-view";

export function saveActivityLogViewSnapshot(snapshot: ActivityLogViewSnapshot) {
  try {
    globalThis.sessionStorage?.setItem(storageKey, JSON.stringify(snapshot));
  } catch {
    // 存储不可用（隐私模式等）时只是不恢复。
  }
}

export function takeActivityLogViewSnapshot(): ActivityLogViewSnapshot | null {
  try {
    const storage = globalThis.sessionStorage;
    if (!storage) return null;
    const value: unknown = JSON.parse(storage.getItem(storageKey) ?? "null");
    storage.removeItem(storageKey);
    return isSnapshot(value) ? value : null;
  } catch {
    return null;
  }
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

function isSnapshot(value: unknown): value is ActivityLogViewSnapshot {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as Record<string, unknown>;
  const filters = snapshot.filters as Record<string, unknown> | null;
  return (
    isStringArray(snapshot.days) &&
    isStringArray(snapshot.sections) &&
    typeof snapshot.scrollY === "number" &&
    !!filters &&
    typeof filters === "object" &&
    (filters.actorUserId === null || typeof filters.actorUserId === "string") &&
    (filters.targetType === null ||
      (activityFilterTypes as readonly unknown[]).includes(filters.targetType))
  );
}
