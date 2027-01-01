"use client";

import { translate } from "i18n/translate";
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
    skipped.linked > 0
      ? translate("transaction.batchDelete.skipped.linked", {
          count: String(skipped.linked),
        })
      : null,
    skipped.accountArchived > 0
      ? translate("transaction.batchDelete.skipped.accountArchived", {
          count: String(skipped.accountArchived),
        })
      : null,
    skipped.forbidden > 0
      ? translate("transaction.batchDelete.skipped.forbidden", {
          count: String(skipped.forbidden),
        })
      : null,
  ].filter((line) => line !== null);
  // 之前已经被删除的记录也算删掉了（列表里还显示着只是因为没重新读取）。
  const removedCount = summary.removedIds.length;
  return {
    description: lines.length > 0 ? lines.join("；") : null,
    title:
      removedCount > 0
        ? translate("transaction.batchDelete.deleted", {
            count: String(removedCount),
          })
        : translate("transaction.batchDelete.nothingDeleted"),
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
    confirmTitle: (count: number) =>
      translate("transaction.batchDelete.confirmTitle", {
        count: String(count),
      }),
    deleteAction,
    onDeleted,
    toFeedback: toTransactionBatchDeleteFeedback,
  });
}
