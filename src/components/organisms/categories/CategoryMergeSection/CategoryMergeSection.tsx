"use client";

import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useState, useTransition } from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { actionPendingMessages } from "config/actionPendingMessages";
import { categoryMergeMessages } from "config/categoryMessages";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { LoadingState } from "molecules/ui/LoadingState";
import { ActionFailureFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { designTokens } from "theme/theme";
import { dialogDrawerZIndex } from "theme/zIndex";
import type {
  Category,
  CategoryActionState,
  CategoryRecordCountsLoadAction,
  CategoryTreeItem,
} from "types/categories";

import { useCategoryActionSuccess } from "../useCategoryActionSuccess";
import { CategoryMergeConfirm } from "./CategoryMergeConfirm";
import { CategoryMergePickList } from "./CategoryMergePickList";
import type { CategoryMergeOption } from "./categoryMergeOptions";

const mergeFormId = "category-merge-form";

type CategoryMergeSectionProps = {
  categories: readonly CategoryTreeItem[];
  loadRecordCountsAction: CategoryRecordCountsLoadAction;
  mergeAction: (formData: FormData) => void;
  mergePending: boolean;
  mergeState: CategoryActionState;
  source: Category;
};

/** 编辑小分类弹窗里的「合并到其他小分类」入口与两层抽屉（#1257）。 */
export function CategoryMergeSection({
  categories,
  loadRecordCountsAction,
  mergeAction,
  mergePending,
  mergeState,
  source,
}: CategoryMergeSectionProps) {
  const [open, setOpen] = useState(false);
  const [recordCounts, setRecordCounts] = useState<Record<
    string,
    number
  > | null>(null);
  const [loadState, setLoadState] = useState<CategoryActionState>({});
  const [loading, startLoading] = useTransition();
  const [target, setTarget] = useState<CategoryMergeOption | null>(null);
  const [keepId, setKeepId] = useState("");
  const sourceParentName =
    categories.find((root) => root.id === source.parent_id)?.name ?? "";

  const openPicker = () => {
    setOpen(true);
    setLoadState({});
    startLoading(async () => {
      const result = await loadRecordCountsAction();
      if (result.recordCounts) {
        setRecordCounts(result.recordCounts);
        return;
      }
      setLoadState(result);
      setOpen(false);
    });
  };
  const selectTarget = (option: CategoryMergeOption) => {
    setTarget(option);
    setKeepId(option.category.id);
  };
  const closeAll = () => {
    if (mergePending) return;
    setTarget(null);
    setOpen(false);
  };
  useCategoryActionSuccess(mergeState, () => {
    setTarget(null);
    setOpen(false);
  });
  const removeId = keepId === source.id ? target?.category.id : source.id;

  return (
    <>
      <ButtonBase
        onClick={openPicker}
        sx={{
          alignItems: "center",
          border: 1,
          borderColor: "divider",
          borderRadius: `${designTokens.radius.md}px`,
          display: "flex",
          gap: 1,
          minHeight: 52,
          px: 2,
          textAlign: "left",
          width: "100%",
        }}
        type="button"
      >
        <Typography sx={{ flex: 1, fontWeight: 700 }}>
          {categoryMergeMessages.entry}
        </Typography>
        <KeyboardArrowRightRoundedIcon color="action" />
      </ButtonBase>

      <BottomEditorDrawer
        closeLabel={categoryMergeMessages.close}
        onClose={closeAll}
        open={open}
        suspended={target !== null}
        title={categoryMergeMessages.pickTitle}
        zIndex={dialogDrawerZIndex}
      >
        {loading || !recordCounts ? (
          <LoadingState />
        ) : (
          <CategoryMergePickList
            categories={categories}
            onSelect={selectTarget}
            recordCounts={recordCounts}
            source={source}
          />
        )}
      </BottomEditorDrawer>

      <BottomEditorDrawer
        closeLabel={categoryMergeMessages.back}
        footer={
          <ActionButton
            color="error"
            disabled={!target}
            form={mergeFormId}
            fullWidth
            pending={mergePending}
            pendingLabel={actionPendingMessages.merge}
            sx={{ borderRadius: `${designTokens.radius.full}px` }}
            type="submit"
            variant="contained"
          >
            {categoryMergeMessages.submit}
          </ActionButton>
        }
        onClose={() => {
          if (!mergePending) setTarget(null);
        }}
        open={open && target !== null}
        title={categoryMergeMessages.confirmTitle}
        zIndex={dialogDrawerZIndex}
      >
        {target && recordCounts ? (
          <form action={mergeAction} id={mergeFormId}>
            <input name="keepCategoryId" type="hidden" value={keepId} />
            <input name="removeCategoryId" type="hidden" value={removeId} />
            <CategoryMergeConfirm
              keepId={keepId}
              onKeepChange={setKeepId}
              source={{
                category: source,
                parentName: sourceParentName,
                recordCount: recordCounts[source.id] ?? 0,
              }}
              target={{
                ...target,
                recordCount: recordCounts[target.category.id] ?? 0,
              }}
            />
          </form>
        ) : null}
      </BottomEditorDrawer>

      <ActionFailureFeedback
        aboveModal
        state={loadState}
        title={categoryMergeMessages.errorTitle}
      />
    </>
  );
}
