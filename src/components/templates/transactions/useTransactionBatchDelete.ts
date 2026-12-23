"use client";

import { useState } from "react";

import { transactionBatchDeleteMessages as m } from "config/transactionMessages";
import { useListSelectionState } from "organisms/listSelection/useListSelection";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import type {
  TransactionBatchVoidAction,
  TransactionBatchVoidSummary,
} from "types/transactions";

export type TransactionBatchDeleteFeedback = {
  description: string | null;
  title: string;
};

/** 删完后的提示：删了几笔；没删的按原因各一句。 */
export function toTransactionBatchDeleteFeedback(
  summary: TransactionBatchVoidSummary,
): TransactionBatchDeleteFeedback {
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

/**
 * 明细多选与批量删除（#1327）：确认后在弹窗内删除，删完退出多选、提示结果，
 * 有删掉的记录时通知页面重新读取列表。
 */
export function useTransactionBatchDelete({
  deleteAction,
  onDeleted,
}: {
  deleteAction?: TransactionBatchVoidAction;
  onDeleted: () => void;
}) {
  const selection = useListSelectionState();
  const confirm = useConfirmDialog();
  const [feedback, setFeedback] =
    useState<TransactionBatchDeleteFeedback | null>(null);

  async function requestDelete() {
    if (!deleteAction) return;
    const ids = selection.selectedIds;
    if (ids.length === 0) return;
    let summary: TransactionBatchVoidSummary | undefined;
    const confirmed = await confirm({
      action: async () => {
        const state = await deleteAction(ids);
        if (state.error) return state.error;
        summary = state.summary;
        return null;
      },
      title: m.confirmTitle(ids.length),
      tone: "delete",
    });
    if (!confirmed || !summary) return;
    selection.exit();
    setFeedback(toTransactionBatchDeleteFeedback(summary));
    if (summary.deletedCount > 0) onDeleted();
  }

  return {
    closeFeedback: () => setFeedback(null),
    enabled: Boolean(deleteAction),
    feedback,
    requestDelete,
    selection,
  };
}
