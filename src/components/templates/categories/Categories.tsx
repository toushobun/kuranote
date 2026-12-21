import { categoryPageMessages } from "config/categoryMessages";
import { routePaths } from "config/paths";

import { CategoryForm } from "organisms/categories/CategoryForm/CategoryForm";
import { CategoryList } from "organisms/categories/CategoryList/CategoryList";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  CategoryAction,
  CategoryActionState,
  CategoryParentOption,
  CategoryRecordCountsLoadAction,
  CategoryReorderAction,
  CategoryTreeItem,
} from "types/categories";

type CategoriesTemplateProps = {
  archiveCategoryAction: CategoryAction;
  archivePending?: boolean;
  archiveState?: CategoryActionState;
  canManageCategories?: boolean;
  categories: CategoryTreeItem[];
  createCategoryAction: CategoryAction;
  createState?: CategoryActionState;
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
  return (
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
      subtitle={categoryPageMessages.subtitle}
      title={categoryPageMessages.title}
    >
      <CategoryList
        archiveCategoryAction={archiveCategoryAction}
        archivePending={archivePending}
        archiveState={archiveState}
        canManageCategories={canManageCategories}
        categories={categories}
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
    </SettingsPageLayout>
  );
}
