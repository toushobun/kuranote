"use client";

import { useState } from "react";

import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { useReturnScrollRestore } from "lib/navigation/useReturnScrollRestore";

import { CategoryForm } from "organisms/categories/CategoryForm/CategoryForm";
import { CategoryList } from "organisms/categories/CategoryList/CategoryList";
import {
  CategoryListToolbar,
  getCategoryListHref,
  useCategoryListFilters,
} from "organisms/categories/CategoryList/CategoryListToolbar";
import type { CategoryEditRequest } from "organisms/categories/CategoryList/useCategoryEditFromUrl";
import { ListBatchDeleteControls } from "organisms/listSelection/ListBatchDeleteControls";
import { ListSelectionHeader } from "organisms/listSelection/ListSelectionHeader";
import { useBatchArchiveDelete } from "organisms/listSelection/useListBatchDelete";
import { ListBatchDeleteScope } from "organisms/listSelection/ListBatchDeleteScope";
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
  /** 从分类详情页的铅笔进来时要打开的编辑（#1528）。 */
  editRequest?: CategoryEditRequest;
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
  editRequest,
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
    messages: {
      confirmTitle: (count: number) =>
        translate("category.batchDelete.confirmTitle", {
          count: String(count),
        }),
      deleted: (count: number) =>
        translate("category.batchDelete.deleted", { count: String(count) }),
      nothingDeleted: translate("category.batchDelete.nothingDeleted"),
      skipped: (count: number) =>
        translate("category.batchDelete.skipped", { count: String(count) }),
    },
  });
  const { selection } = batchDelete;
  const filters = useCategoryListFilters();
  // 从分类详情返回时回到刚才的滚动位置。
  const listHref = getCategoryListHref(filters);
  const [initialListHref] = useState(listHref);
  useReturnScrollRestore(initialListHref, listHref);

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
          label: translate("category.page.backToSettings"),
        }}
        header={
          selection.active ? (
            <ListSelectionHeader
              selection={selection}
              unit={translate("category.batchDelete.unit")}
            />
          ) : undefined
        }
        stickyHeader
        title={translate("category.page.title")}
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
        <ListBatchDeleteScope batchDelete={batchDelete}>
          <CategoryList
            archiveCategoryAction={archiveCategoryAction}
            archivePending={archivePending}
            archiveState={archiveState}
            canManageCategories={canManageCategories}
            categories={categories}
            editRequest={editRequest}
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
        </ListBatchDeleteScope>
      </SettingsPageLayout>
      <ListBatchDeleteControls
        batchDelete={batchDelete}
        unit={translate("category.batchDelete.unit")}
      />
    </>
  );
}
