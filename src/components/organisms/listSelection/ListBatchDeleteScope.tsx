"use client";

import type { ReactNode } from "react";

import {
  ListRemovedRowsContext,
  ListRowDeleteContext,
} from "./useListRowDelete";
import type { ListBatchDelete } from "./useListBatchDelete";
import { ListSelectionContext } from "./useListSelection";

/**
 * 列表里的行共用的多选（#1327）与左滑删除（#1387）；不能删除时两者都不提供。
 * selectable 为 false 的列表（如搜索结果，没有多选入口）只能左滑删除。
 */
export function ListBatchDeleteScope({
  batchDelete,
  children,
  selectable = true,
}: {
  batchDelete: ListBatchDelete;
  children: ReactNode;
  selectable?: boolean;
}) {
  const enabled = batchDelete.enabled;
  return (
    <ListSelectionContext.Provider
      value={enabled && selectable ? batchDelete.selection : null}
    >
      <ListRowDeleteContext.Provider
        value={enabled ? (id) => void batchDelete.requestDeleteOne(id) : null}
      >
        <ListRemovedRowsContext.Provider value={batchDelete.removedIds}>
          {children}
        </ListRemovedRowsContext.Provider>
      </ListRowDeleteContext.Provider>
    </ListSelectionContext.Provider>
  );
}
