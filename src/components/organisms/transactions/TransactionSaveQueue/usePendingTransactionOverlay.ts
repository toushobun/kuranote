"use client";

import { useMemo } from "react";

import {
  buildPendingTransactionOverlay,
  type PendingTransactionOverlay,
} from "utils/transactionSaveQueue/pendingTransactionOverlay";

import {
  useTransactionSaveQueue,
  useTransactionSaveQueueItems,
} from "./TransactionSaveQueueProvider";

/** 当前账本待上传的记账，整理成列表叠加内容（#1270）。 */
export function usePendingTransactionOverlay(): PendingTransactionOverlay {
  const ledgerId = useTransactionSaveQueue()?.ledgerId ?? null;
  const items = useTransactionSaveQueueItems();
  return useMemo(
    () =>
      buildPendingTransactionOverlay(
        items.filter((item) => item.ledgerId === ledgerId),
      ),
    [items, ledgerId],
  );
}
