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
  ].filter((line) => line !== null);
  // 之前已经被删除的记录也算删掉了（列表里还显示着只是因为没重新读取）。
  const removedCount = summary.removedIds.length;
  return {
    description: lines.length > 0 ? lines.join("；") : null,
    title: removedCount > 0 ? m.deleted(removedCount) : m.nothingDeleted,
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
