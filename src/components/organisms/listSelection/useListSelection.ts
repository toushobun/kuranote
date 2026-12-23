"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

/**
 * 列表多选（#1327）的选择状态。全选只选当前显示出来的行：
 * 每行显示时登记自己的 id，收起分组等让行消失时取消登记，也不再算作已选。
 */
export function useListSelectionState() {
  const [active, setActive] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [visibleIds, setVisibleIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const visibleSelectedIds = [...selectedIds].filter((id) =>
    visibleIds.has(id),
  );
  const allSelected =
    visibleIds.size > 0 && visibleSelectedIds.length === visibleIds.size;

  function enter(id?: string) {
    setActive(true);
    setSelectedIds(new Set(id ? [id] : []));
  }

  function exit() {
    setActive(false);
    setSelectedIds(new Set());
  }

  function toggle(id: string) {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelectedIds(allSelected ? new Set() : new Set(visibleIds));
  }

  const register = useCallback((id: string) => {
    setVisibleIds((previous) => new Set(previous).add(id));
    return () =>
      setVisibleIds((previous) => {
        const next = new Set(previous);
        next.delete(id);
        return next;
      });
  }, []);

  return {
    active,
    allSelected,
    enter,
    exit,
    isSelected: (id: string) => selectedIds.has(id),
    register,
    selectedIds: visibleSelectedIds,
    toggle,
    toggleAll,
  };
}

export type ListSelection = ReturnType<typeof useListSelectionState>;

export const ListSelectionContext = createContext<ListSelection | null>(null);

/**
 * 列表里的一行：在多选列表里时返回选择状态与操作；不在多选列表里（如首页最近记录）
 * 返回 null，行保持原来的样子。enabled 为 false 的行（如还在上传的记录）不能选。
 */
export function useSelectableItem(id: string, enabled = true) {
  const selection = useContext(ListSelectionContext);
  const canSelect = Boolean(selection) && enabled;
  const active = canSelect && Boolean(selection?.active);
  const register = selection?.register;

  useEffect(() => {
    if (!active || !register) return;
    return register(id);
  }, [active, id, register]);

  if (!selection || !canSelect) return null;
  return {
    active,
    enter: () => selection.enter(id),
    selected: active && selection.isSelected(id),
    toggle: () => selection.toggle(id),
  };
}

/** 所在列表是否正在多选：多选时隐藏编辑、排序、新增等入口。 */
export function useListSelectionActive() {
  return Boolean(useContext(ListSelectionContext)?.active);
}
