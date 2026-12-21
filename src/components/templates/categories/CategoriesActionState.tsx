"use client";

import { useActionState, useState, type ComponentProps } from "react";

import {
  ActionFailureFeedback,
  SuccessFeedbackDialog,
} from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import {
  categoryMergeMessages,
  categoryMoveMessages,
} from "config/categoryMessages";
import type {
  CategoryActionState,
  CategoryStateAction,
} from "types/categories";

import { CategoriesTemplate } from "./Categories";

const initialCategoryActionState: CategoryActionState = {};

function CategorySuccessFeedback({ state }: { state: CategoryActionState }) {
  const [closedState, setClosedState] = useState<CategoryActionState | null>(
    null,
  );

  return (
    <SuccessFeedbackDialog
      aboveModal
      bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
      onClose={() => setClosedState(state)}
      open={!!state.success && state !== closedState}
      title={state.success}
    />
  );
}

type CategoriesActionStateTemplateProps = Omit<
  ComponentProps<typeof CategoriesTemplate>,
  | "archiveCategoryAction"
  | "archivePending"
  | "archiveState"
  | "createCategoryAction"
  | "createState"
  | "mergeCategoryAction"
  | "mergePending"
  | "mergeState"
  | "onCreateFeedback"
  | "onMoveFeedback"
  | "onReorderError"
  | "updateCategoryAction"
  | "updateState"
> & {
  archiveCategoryAction: CategoryStateAction;
  createCategoryAction: CategoryStateAction;
  mergeCategoryAction: CategoryStateAction;
  updateCategoryAction: CategoryStateAction;
};

export function CategoriesActionStateTemplate({
  archiveCategoryAction,
  createCategoryAction,
  mergeCategoryAction,
  updateCategoryAction,
  ...templateProps
}: CategoriesActionStateTemplateProps) {
  const [createState, createAction] = useActionState(
    createCategoryAction,
    initialCategoryActionState,
  );
  const [createFeedback, setCreateFeedback] = useState(
    initialCategoryActionState,
  );
  const [updateState, updateAction, updatePending] = useActionState(
    updateCategoryAction,
    initialCategoryActionState,
  );
  const [archiveState, archiveAction, archivePending] = useActionState(
    archiveCategoryAction,
    initialCategoryActionState,
  );
  const [mergeState, mergeAction, mergePending] = useActionState(
    mergeCategoryAction,
    initialCategoryActionState,
  );
  const [moveFeedback, setMoveFeedback] = useState(initialCategoryActionState);
  const [reorderState, setReorderState] = useState<CategoryActionState>(
    initialCategoryActionState,
  );

  return (
    <>
      <CategoriesTemplate
        {...templateProps}
        archiveCategoryAction={archiveAction}
        archivePending={archivePending}
        archiveState={archiveState}
        createCategoryAction={createAction}
        createState={createState}
        mergeCategoryAction={mergeAction}
        mergePending={mergePending}
        mergeState={mergeState}
        onCreateFeedback={setCreateFeedback}
        onMoveFeedback={setMoveFeedback}
        onReorderError={setReorderState}
        updateCategoryAction={updateAction}
        updatePending={updatePending}
        updateState={updateState}
      />
      <CategorySuccessFeedback state={createFeedback} />
      <CategorySuccessFeedback state={updateState} />
      <CategorySuccessFeedback state={archiveState} />
      <CategorySuccessFeedback state={mergeState} />
      <CategorySuccessFeedback state={moveFeedback} />
      <ActionFailureFeedback
        aboveModal
        state={createState}
        title="分类新增失败"
      />
      <ActionFailureFeedback
        aboveModal
        state={updateState}
        title="分类更新失败"
      />
      <ActionFailureFeedback
        aboveModal
        state={mergeState}
        title={categoryMergeMessages.errorTitle}
      />
      <ActionFailureFeedback
        aboveModal
        state={moveFeedback}
        title={categoryMoveMessages.failureTitle}
      />
      <ActionFailureFeedback
        aboveModal
        state={reorderState}
        title="分类排序保存失败"
      />
    </>
  );
}
