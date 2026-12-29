"use client";

import { useMemo } from "react";

import {
  buildPendingTransactionOverlay,
  withoutAddedPendingTransactions,
  type PendingTransactionOverlay,
} from "utils/transactionSaveQueue/pendingTransactionOverlay";

import {
  useTransactionSaveQueue,
  useTransactionSaveQueueItems,
} from "./TransactionSaveQueueProvider";

/**
 * 当前账本待上传的记账，整理成列表叠加内容（#1270）。
 * 筛选、搜索结果等列表传 includeAddedRows: false，只叠加已有的行。
 */
export function usePendingTransactionOverlay({
  includeAddedRows = true,
}: { includeAddedRows?: boolean } = {}): PendingTransactionOverlay {
  const ledgerId = useTransactionSaveQueue()?.ledgerId ?? null;
  const items = useTransactionSaveQueueItems();
  return useMemo(() => {
    const overlay = buildPendingTransactionOverlay(
      items.filter((item) => item.ledgerId === ledgerId),
    );
    return includeAddedRows
      ? overlay
      : withoutAddedPendingTransactions(overlay);
  }, [includeAddedRows, items, ledgerId]);
}
