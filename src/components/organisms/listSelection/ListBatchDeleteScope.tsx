"use client";

import type { ReactNode } from "react";

import { ListRowDeleteContext } from "./useListRowDelete";
import type { ListBatchDelete } from "./useListBatchDelete";
import { ListSelectionContext } from "./useListSelection";

/** 列表里的行共用的多选（#1327）与左滑删除（#1387）；不能删除时两者都不提供。 */
export function ListBatchDeleteScope({
  batchDelete,
  children,
}: {
  batchDelete: ListBatchDelete;
  children: ReactNode;
}) {
  const enabled = batchDelete.enabled;
  return (
    <ListSelectionContext.Provider
      value={enabled ? batchDelete.selection : null}
    >
      <ListRowDeleteContext.Provider
        value={enabled ? (id) => void batchDelete.requestDeleteOne(id) : null}
      >
        {children}
      </ListRowDeleteContext.Provider>
    </ListSelectionContext.Provider>
  );
}
