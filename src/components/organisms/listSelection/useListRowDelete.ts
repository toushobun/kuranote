"use client";

import { createContext, useContext } from "react";

import { listRowSwipeMessages } from "config/listSelectionMessages";
import type { SwipeAction } from "molecules/ui/SwipeActionRow/SwipeActionRow";

/** 已经删掉、等重新读取的行（明细）：列表马上不显示，不用等读取完。 */
export const ListRemovedRowsContext = createContext<ReadonlySet<string>>(
  new Set(),
);

export function useRemovedListRows() {
  return useContext(ListRemovedRowsContext);
}

/** 列表左滑删除一项（#1387）：所在列表能删除时提供，确认后删除。 */
export const ListRowDeleteContext = createContext<
  ((id: string) => void) | null
>(null);

/**
 * 这一行左滑时露出的「删除」。所在列表不能删除（如首页最近记录、没有权限）
 * 或这一行不能删时返回空数组。
 */
export function useListRowDeleteActions(
  id: string,
  enabled = true,
): SwipeAction[] {
  const deleteOne = useContext(ListRowDeleteContext);
  if (!deleteOne || !enabled) return [];
  return [
    {
      key: "delete",
      label: listRowSwipeMessages.delete,
      onClick: () => deleteOne(id),
      tone: "delete",
    },
  ];
}
