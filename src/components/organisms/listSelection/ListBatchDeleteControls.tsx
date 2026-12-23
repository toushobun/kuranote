"use client";

import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";

import { ListSelectionDeleteBar } from "./ListSelectionDeleteBar";
import type { ListBatchDelete } from "./useListBatchDelete";

/** 多选时的底部删除栏，以及删完后的结果提示（#1327）。 */
export function ListBatchDeleteControls({
  batchDelete,
  unit,
}: {
  batchDelete: ListBatchDelete;
  /** 计数单位，如「笔」「个商家」。 */
  unit: string;
}) {
  const { feedback, selection } = batchDelete;
  return (
    <>
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        description={feedback?.description}
        onClose={batchDelete.closeFeedback}
        open={feedback !== null}
        title={feedback?.title ?? ""}
      />
      {selection.active ? (
        <ListSelectionDeleteBar
          count={selection.selectedIds.length}
          onDelete={() => void batchDelete.requestDelete()}
          unit={unit}
        />
      ) : null}
    </>
  );
}
