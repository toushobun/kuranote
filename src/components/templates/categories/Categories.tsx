"use client";

import {
  categoryBatchDeleteMessages,
  categoryPageMessages,
} from "config/categoryMessages";
import { routePaths } from "config/paths";

import { CategoryForm } from "organisms/categories/CategoryForm/CategoryForm";
import { CategoryList } from "organisms/categories/CategoryList/CategoryList";
import {
  CategoryListToolbar,
  useCategoryListFilters,
} from "organisms/categories/CategoryList/CategoryListToolbar";
import { ListBatchDeleteControls } from "organisms/listSelection/ListBatchDeleteControls";
import { ListSelectionHeader } from "organisms/listSelection/ListSelectionHeader";
import { useBatchArchiveDelete } from "organisms/listSelection/useListBatchDelete";
import { ListSelectionContext } from "organisms/listSelection/useListSelection";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  CategoryAction,
  CategoryActionState,
  CategoryParentOption,
  CategoryRecordCountsLoadAction,
  CategoryReorderAction,
  CategoryTreeItem,
} from "types/categories";
import type { BatchArchiveAction } from "types/listSelection";

type CategoriesTemplateProps = {
  archiveCategoryAction: CategoryAction;
  archivePending?: boolean;
  archiveState?: CategoryActionState;
  canManageCategories?: boolean;
  categories: CategoryTreeItem[];
  createCategoryAction: CategoryAction;
  createState?: CategoryActionState;
  /** 多选删除小分类（#1327）。 */
  deleteCategoriesAction?: BatchArchiveAction;
  ledgerId: string;
  loadRecordCountsAction: CategoryRecordCountsLoadAction;
  mergeCategoryAction: CategoryAction;
  mergePending?: boolean;
  mergeState?: CategoryActionState;
  moveCategoryAction: CategoryReorderAction;
  onCreateFeedback?: (state: CategoryActionState) => void;
  onMoveFeedback: (state: CategoryActionState) => void;
  onReorderError: (state: CategoryActionState) => void;
  parentOptions: CategoryParentOption[];
  reorderCategoryAction: CategoryReorderAction;
  updateCategoryAction: CategoryAction;
  updatePending?: boolean;
  updateState?: CategoryActionState;
};

export function CategoriesTemplate({
  archiveCategoryAction,
  archivePending,
  archiveState,
  canManageCategories = true,
  categories,
  createCategoryAction,
  createState,
  deleteCategoriesAction,
  ledgerId,
  loadRecordCountsAction,
  mergeCategoryAction,
  mergePending,
  mergeState,
  moveCategoryAction,
  onCreateFeedback,
  onMoveFeedback,
  onReorderError,
  parentOptions,
  reorderCategoryAction,
  updateCategoryAction,
  updatePending,
  updateState,
}: CategoriesTemplateProps) {
  const batchDelete = useBatchArchiveDelete({
    deleteAction: canManageCategories ? deleteCategoriesAction : undefined,
    messages: categoryBatchDeleteMessages,
  });
  const { selection } = batchDelete;
  const filters = useCategoryListFilters();

  return (
    <>
      <SettingsPageLayout
        action={
          canManageCategories ? (
            <CategoryForm
              createCategoryAction={createCategoryAction}
              createState={createState}
              onCreateFeedback={onCreateFeedback}
              parentOptions={parentOptions}
            />
          ) : null
        }
        back={{
          href: routePaths.settings,
          label: categoryPageMessages.backToSettings,
        }}
        header={
          selection.active ? (
            <ListSelectionHeader
              selection={selection}
              unit={categoryBatchDeleteMessages.unit}
            />
          ) : undefined
        }
        stickyHeader
        title={categoryPageMessages.title}
        toolbar={
          categories.length > 0 ? (
            <CategoryListToolbar
              filters={filters}
              onEnterSelection={
                batchDelete.enabled && !selection.active
                  ? () => selection.enter()
                  : undefined
              }
            />
          ) : null
        }
      >
        <ListSelectionContext.Provider
          value={batchDelete.enabled ? selection : null}
        >
          <CategoryList
            archiveCategoryAction={archiveCategoryAction}
            archivePending={archivePending}
            archiveState={archiveState}
            canManageCategories={canManageCategories}
            categories={categories}
            filters={filters}
            ledgerId={ledgerId}
            loadRecordCountsAction={loadRecordCountsAction}
            mergeCategoryAction={mergeCategoryAction}
            mergePending={mergePending}
            mergeState={mergeState}
            moveCategoryAction={moveCategoryAction}
            onMoveFeedback={onMoveFeedback}
            onReorderError={onReorderError}
            reorderCategoryAction={reorderCategoryAction}
            updateCategoryAction={updateCategoryAction}
            updatePending={updatePending}
            updateState={updateState}
          />
        </ListSelectionContext.Provider>
      </SettingsPageLayout>
      <ListBatchDeleteControls
        batchDelete={batchDelete}
        unit={categoryBatchDeleteMessages.unit}
      />
    </>
  );
}
