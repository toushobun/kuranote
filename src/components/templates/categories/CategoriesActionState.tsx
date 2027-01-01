"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
} from "react";

import {
  ActionFailureFeedback,
  useFeedbackToasts,
} from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { translate } from "i18n/translate";
import type {
  CategoryActionState,
  CategoryStateAction,
} from "types/categories";

import { CategoriesTemplate } from "./Categories";

const initialCategoryActionState: CategoryActionState = {};

/** 每次操作完成（新的结果对象）弹一条成功提示，连续移动、编辑时新的把旧的往上挤。 */
function useCategorySuccessToast(
  state: CategoryActionState,
  showSuccess: ReturnType<typeof useFeedbackToasts>["showSuccess"],
) {
  const shownStateRef = useRef(state);

  useEffect(() => {
    if (shownStateRef.current === state) return;
    shownStateRef.current = state;
    if (state.success) showSuccess({ title: state.success });
  }, [showSuccess, state]);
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
  const successToasts = useFeedbackToasts({
    aboveModal: true,
    bottomOffset: bottomNavigationLayout.feedbackBottomOffset,
  });
  const { showSuccess } = successToasts;
  useCategorySuccessToast(createFeedback, showSuccess);
  useCategorySuccessToast(updateState, showSuccess);
  useCategorySuccessToast(archiveState, showSuccess);
  useCategorySuccessToast(mergeState, showSuccess);
  useCategorySuccessToast(moveFeedback, showSuccess);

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
      {successToasts.element}
      <ActionFailureFeedback
        aboveModal
        state={createState}
        title={translate("categoryUi.CategoriesActionState.createFailed")}
      />
      <ActionFailureFeedback
        aboveModal
        state={updateState}
        title={translate("categoryUi.CategoriesActionState.updateFailed")}
      />
      <ActionFailureFeedback
        aboveModal
        state={mergeState}
        title={translate("category.merge.errorTitle")}
      />
      <ActionFailureFeedback
        aboveModal
        state={moveFeedback}
        title={translate("category.move.failureTitle")}
      />
      <ActionFailureFeedback
        aboveModal
        state={reorderState}
        title={translate("categoryUi.CategoriesActionState.sortFailed")}
      />
    </>
  );
}
