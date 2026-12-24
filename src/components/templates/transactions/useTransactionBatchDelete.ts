"use client";

import { transactionBatchDeleteMessages as m } from "config/transactionMessages";
import {
  type ListBatchDeleteFeedback,
  useListBatchDelete,
} from "organisms/listSelection/useListBatchDelete";
import type {
  TransactionBatchVoidAction,
  TransactionBatchVoidSummary,
} from "types/transactions";

/** 删完后的提示：删了几笔；没删的按原因各一句。 */
export function toTransactionBatchDeleteFeedback(
  summary: TransactionBatchVoidSummary,
): ListBatchDeleteFeedback {
  const { skipped } = summary;
  const lines = [
    skipped.linked > 0 ? m.skipped.linked(skipped.linked) : null,
    skipped.accountArchived > 0
      ? m.skipped.accountArchived(skipped.accountArchived)
      : null,
    skipped.forbidden > 0 ? m.skipped.forbidden(skipped.forbidden) : null,
    skipped.notFound > 0 ? m.skipped.notFound(skipped.notFound) : null,
  ].filter((line) => line !== null);
  return {
    description: lines.length > 0 ? lines.join("；") : null,
    title:
      summary.deletedCount > 0
        ? m.deleted(summary.deletedCount)
        : m.nothingDeleted,
  };
}

/** 明细多选与批量删除（#1327）。 */
export function useTransactionBatchDelete({
  deleteAction,
  onDeleted,
}: {
  deleteAction?: TransactionBatchVoidAction;
  onDeleted: () => void;
}) {
  return useListBatchDelete({
    confirmTitle: m.confirmTitle,
    deleteAction,
    onDeleted,
    toFeedback: toTransactionBatchDeleteFeedback,
  });
}
