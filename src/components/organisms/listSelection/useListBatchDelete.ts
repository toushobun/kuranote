"use client";

import { useState } from "react";

import { listRowSwipeMessages } from "config/listSelectionMessages";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import type { ActionState } from "types/actions";
import type {
  BatchArchiveAction,
  BatchArchiveSummary,
} from "types/listSelection";

import { useListSelectionState } from "./useListSelection";

export type ListBatchDeleteFeedback = {
  description: string | null;
  title: string;
};

type BatchDeleteSummary = { deletedCount: number };

/**
 * 列表多选与批量删除（#1327）：确认后在弹窗内删除，删完退出多选、提示结果，
 * 有删掉的项目时通知页面。明细、商家、分类共用。
 */
export function useListBatchDelete<S extends BatchDeleteSummary>({
  confirmDescription,
  confirmTitle,
  deleteAction,
  onDeleted,
  toFeedback,
}: {
  confirmDescription?: string;
  confirmTitle: (count: number) => string;
  deleteAction?: (ids: string[]) => Promise<ActionState & { summary?: S }>;
  onDeleted?: () => void;
  toFeedback: (summary: S) => ListBatchDeleteFeedback;
}) {
  const selection = useListSelectionState();
  const confirm = useConfirmDialog();
  const [feedback, setFeedback] = useState<ListBatchDeleteFeedback | null>(
    null,
  );

  /**
   * 确认后删除。多选时删完退出多选并提示结果；左滑删一项（#1387）时删掉了只提示
   * 「删除成功」，没删掉时说明原因。
   */
  async function confirmAndDelete(ids: string[], single: boolean) {
    if (!deleteAction || ids.length === 0) return;
    let summary: S | undefined;
    const confirmed = await confirm({
      action: async () => {
        const state = await deleteAction(ids);
        if (state.error) return state.error;
        summary = state.summary;
        return null;
      },
      description: confirmDescription,
      title: confirmTitle(ids.length),
      tone: "delete",
    });
    if (!confirmed || !summary) return;
    if (!single) selection.exit();
    setFeedback(
      single && summary.deletedCount > 0
        ? { description: null, title: listRowSwipeMessages.deleteSuccess }
        : toFeedback(summary),
    );
    if (summary.deletedCount > 0) onDeleted?.();
  }

  return {
    closeFeedback: () => setFeedback(null),
    enabled: Boolean(deleteAction),
    feedback,
    requestDelete: () => confirmAndDelete(selection.selectedIds, false),
    requestDeleteOne: (id: string) => confirmAndDelete([id], true),
    selection,
  };
}

export type ListBatchDelete = ReturnType<typeof useListBatchDelete>;

type BatchArchiveMessages = {
  confirmDescription: string;
  confirmTitle: (count: number) => string;
  deleted: (count: number) => string;
  nothingDeleted: string;
  skipped: (count: number) => string;
};

/** 商家、分类多选删除（#1327）：删了几个，没删的只说一句。 */
export function useBatchArchiveDelete({
  deleteAction,
  messages,
}: {
  deleteAction?: BatchArchiveAction;
  messages: BatchArchiveMessages;
}) {
  return useListBatchDelete({
    confirmDescription: messages.confirmDescription,
    confirmTitle: messages.confirmTitle,
    deleteAction,
    toFeedback: (summary: BatchArchiveSummary) => ({
      description:
        summary.skippedCount > 0
          ? messages.skipped(summary.skippedCount)
          : null,
      title:
        summary.deletedCount > 0
          ? messages.deleted(summary.deletedCount)
          : messages.nothingDeleted,
    }),
  });
}
