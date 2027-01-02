"use client";

import { useMemo } from "react";

import { recurringOccurrenceFields } from "internal/recurring";
import { useTransactionSaveQueueItems } from "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider";
import { recurringOccurrenceKey } from "utils/recurring/recurringPending";

/** 本机还在上传的记一笔里，从待记账打开的那些（上传完成前先不显示在待记账里）。 */
export function useQueuedRecurringOccurrenceKeys() {
  const items = useTransactionSaveQueueItems();
  return useMemo(() => {
    const keys = new Set<string>();
    for (const item of items) {
      const fields = new Map(item.fields);
      const id = fields.get(recurringOccurrenceFields.entryId);
      const dueDate = fields.get(recurringOccurrenceFields.dueDate);
      if (id && dueDate) keys.add(recurringOccurrenceKey(id, dueDate));
    }
    return keys;
  }, [items]);
}
