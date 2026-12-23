"use client";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import ArchiveRoundedIcon from "@mui/icons-material/ArchiveRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import Box from "@mui/material/Box";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import {
  DataItemCard,
  dataItemCardPadding,
  dataItemCardRowBleedSx,
} from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import {
  categoryArchiveConfirmMessages,
  categoryArchiveMessages,
  categoryMoveMessages,
  categoryPageMessages,
  categorySearchMessages,
  categorySystemMessages,
} from "config/categoryMessages";
import { actionPendingMessages } from "config/actionPendingMessages";
import { transactionFlowLabels } from "config/transactionMessages";
import { FlowTypeTabs } from "molecules/transactions/FlowTypeTabs/FlowTypeTabs";
import { DestructiveSubmitButton } from "molecules/ui/DestructiveSubmitButton/DestructiveSubmitButton";
import { EmptyState } from "molecules/ui/EmptyState";
import { SearchNoResults } from "molecules/ui/SearchNoResults";
import {
  ExpandableGroupCard,
  ExpandableGroupEmptyText,
} from "molecules/ui/ExpandableGroupCard/ExpandableGroupCard";
import { useGroupExpansion } from "molecules/ui/ExpandableGroupCard/useGroupExpansion";
import { expandableGroupContentRowBleedSx } from "molecules/ui/ExpandableGroupHeader/ExpandableGroupHeader";
import { ListSearchField } from "molecules/ui/ListSearchField/ListSearchField";
import { SortableDragHandle } from "molecules/ui/SortableList/SortableDragHandle/SortableDragHandle";
import {
  SortableItem,
  type SortableHandleProps,
} from "molecules/ui/SortableList/SortableItem";
import { ListSelectionEnterButton } from "organisms/listSelection/ListSelectionEnterButton";
import { useListSelectionActive } from "organisms/listSelection/useListSelection";
import { designTokens } from "theme/theme";
import { transactionFlowColors } from "theme/transactionColors";
import type {
  CategoryAction,
  CategoryActionState,
  CategoryRecordCountsLoadAction,
  CategoryReorderAction,
  Category,
  CategoryTreeItem,
} from "types/categories";

import { CategoryDialogActions } from "../CategoryDialogActions/CategoryDialogActions";
import { CategoryIconField } from "../CategoryIconField/CategoryIconField";
import { CategoryMergeSection } from "../CategoryMergeSection/CategoryMergeSection";
import { CategoryRow } from "../CategoryRow/CategoryRow";
import { useCategoryActionSuccess } from "../useCategoryActionSuccess";
import { CategoryParentDropZone, CategoryTreeDnd } from "./CategoryTreeDnd";
import { useCategoryList } from "./useCategoryList";

type CategoryListProps = {
  archiveCategoryAction: CategoryAction;
  /** 传入时搜索框右边显示「选择」，进入多选删除（#1327）。 */
  onEnterSelection?: () => void;
  archivePending?: boolean;
  archiveState?: CategoryActionState;
  canManageCategories?: boolean;
  categories: CategoryTreeItem[];
  /** 展开状态按账本记在本次浏览里。 */
  ledgerId: string;
  loadRecordCountsAction: CategoryRecordCountsLoadAction;
  mergeCategoryAction: CategoryAction;
  mergePending?: boolean;
  mergeState?: CategoryActionState;
  moveCategoryAction: CategoryReorderAction;
  onMoveFeedback: (state: CategoryActionState) => void;
  onReorderError: (state: CategoryActionState) => void;
  reorderCategoryAction: CategoryReorderAction;
  updateCategoryAction: CategoryAction;
  updatePending?: boolean;
  updateState?: CategoryActionState;
};

// 未传入归档、合并结果时共用同一个对象，才能判断提交后是否有新结果。
const initialArchiveState: CategoryActionState = {};

/** 大分类标题行右侧的编辑与拖动；多选时藏起来（#1327）。 */
function CategoryGroupActions({
  category,
  handleProps,
  onEdit,
}: {
  category: Category;
  handleProps: SortableHandleProps;
  onEdit: (category: Category) => void;
}) {
  return (
    <>
      {!category.system_key ? (
        <IconButton
          aria-label={categoryPageMessages.editLabel(category.name)}
          onClick={() => onEdit(category)}
          size="small"
          type="button"
        >
          <EditRoundedIcon fontSize="small" />
        </IconButton>
      ) : null}
      <SortableDragHandle handleProps={handleProps} name={category.name} />
    </>
  );
}

function CategoryGroupCaption({
  category,
  dropHint,
}: {
  category: CategoryTreeItem;
  /** 拖动小分类悬停时代替「N 个小分类」显示。 */
  dropHint?: string;
}) {
  return (
    <>
      {category.system_key ? (
        <Typography color="textSecondary" variant="caption">
          {categorySystemMessages.badge}
        </Typography>
      ) : null}
      {dropHint ? (
        <Typography
          color="primary"
          sx={{ fontWeight: 700, lineHeight: 1.4 }}
          variant="body2"
        >
          {dropHint}
        </Typography>
      ) : (
        <Typography
          color="textSecondary"
          sx={{ lineHeight: 1.4 }}
          variant="body2"
        >
          {categoryPageMessages.childCount(category.children.length)}
        </Typography>
      )}
    </>
  );
}

// 拖动小分类时跟手的是 DragOverlay，原位置留一个半透明占位。
const childSortableSx = {
  "&[data-dragging]": { boxShadow: "none", opacity: 0.4 },
} as const;

// 跟手的小分类行：带卡片底色与阴影，看得出被拿起来了。
const childOverlaySx = {
  bgcolor: "var(--user-theme-card-bg, var(--mui-palette-background-paper))",
  borderRadius: `${designTokens.radius.item}px`,
  boxShadow: 3,
  px: 1,
} as const;

export function CategoryList({
  archiveCategoryAction,
  archivePending = false,
  archiveState = initialArchiveState,
  canManageCategories = true,
  categories,
  loadRecordCountsAction,
  mergeCategoryAction,
  mergePending = false,
  mergeState = initialArchiveState,
  ledgerId,
  moveCategoryAction,
  onEnterSelection,
  onMoveFeedback,
  onReorderError,
  reorderCategoryAction,
  updateCategoryAction,
  updatePending = false,
  updateState,
}: CategoryListProps) {
  const selecting = useListSelectionActive();
  const {
    closeEditor,
    editingCategory,
    editingIconName,
    editingName,
    isEditorOpen,
    isSearching,
    searchQuery,
    setSearchQuery,
    isPending,
    openEditor,
    editorDirty,
    resetEditor,
    selectedType,
    setEditingIconName,
    setEditingName,
    setSelectedType,
    submitCategoryMove,
    submitCategoryOrder,
    searchResults,
    visibleCategories,
  } = useCategoryList({
    categories,
    moveCategoryAction,
    onMoveFeedback,
    onReorderError,
    reorderCategoryAction,
  });
  const expansion = useGroupExpansion(`categories:${ledgerId}`);
  const canEdit = canManageCategories && !selecting;
  const childById = new Map(
    visibleCategories.flatMap((category) =>
      category.children.map((child) => [child.id, child] as const),
    ),
  );

  const guard = useUnsavedChangesGuard({
    isDirty: editorDirty,
    saveFormId: "category-edit-form",
    layer: 0,
    active: isEditorOpen,
    onClose: closeEditor,
  });
  const requestCloseEditor = guard.requestClose;
  useCategoryActionSuccess(updateState, closeEditor);
  useCategoryActionSuccess(archiveState, closeEditor);
  useCategoryActionSuccess(mergeState, closeEditor);

  const searchPlaceholder = categorySearchMessages.placeholder(
    transactionFlowLabels[selectedType],
  );

  if (categories.length === 0) {
    return <EmptyState title="还没有分类" />;
  }

  return (
    <Stack spacing={2.5}>
      <FlowTypeTabs
        ariaLabel={categoryPageMessages.typeTabsLabel}
        onChange={setSelectedType}
        value={selectedType}
      />
      <ListSearchField
        ariaLabel={searchPlaceholder}
        onChange={setSearchQuery}
        placeholder={searchPlaceholder}
        trailing={
          onEnterSelection && !selecting ? (
            <ListSelectionEnterButton onClick={onEnterSelection} />
          ) : null
        }
        value={searchQuery}
      />

      {isSearching ? (
        searchResults.length === 0 ? (
          <SearchNoResults />
        ) : (
          <DataItemCard
            data-testid="category-search-results"
            disablePadding
            sx={{ px: dataItemCardPadding, py: 0.5 }}
          >
            {searchResults.map(({ child, parent }) => (
              <CategoryRow
                canManageCategories={canManageCategories}
                caption={parent.name}
                category={child}
                key={child.id}
                onEdit={openEditor}
                sx={dataItemCardRowBleedSx}
              />
            ))}
          </DataItemCard>
        )
      ) : visibleCategories.length === 0 ? (
        <EmptyState
          title={`还没有${transactionFlowLabels[selectedType]}分类`}
        />
      ) : (
        <CategoryTreeDnd
          key={selectedType}
          disabled={isPending || !canEdit}
          expandedIds={expansion.expandedIds}
          onMoveChild={submitCategoryMove}
          onReorderChildren={(parentId, ids) =>
            submitCategoryOrder(ids, parentId, selectedType)
          }
          onReorderRoots={(ids) => submitCategoryOrder(ids, null, selectedType)}
          renderChildOverlay={(childId) => {
            const child = childById.get(childId);
            return child ? (
              <Box sx={childOverlaySx}>
                <CategoryRow
                  canManageCategories={canManageCategories}
                  category={child}
                  handleProps={{}}
                  onEdit={() => {}}
                />
              </Box>
            ) : null;
          }}
          roots={visibleCategories}
        >
          {({ childIdsOf, draggingChildId, draggingRoots, dropParentId }) => (
            <DataItemCardList>
              {visibleCategories.map((category) => {
                const childIds = childIdsOf(category.id);
                const isDropTarget = dropParentId === category.id;
                return (
                  <SortableItem
                    key={category.id}
                    id={category.id}
                    sx={{ borderRadius: `${designTokens.radius.md}px` }}
                  >
                    {(handleProps) => (
                      <CategoryParentDropZone
                        active={!!draggingChildId}
                        parentId={category.id}
                      >
                        <ExpandableGroupCard
                          actions={
                            canEdit ? (
                              <CategoryGroupActions
                                category={category}
                                handleProps={handleProps}
                                onEdit={openEditor}
                              />
                            ) : null
                          }
                          caption={
                            <CategoryGroupCaption
                              category={category}
                              dropHint={
                                isDropTarget
                                  ? categoryMoveMessages.dropHint(category.name)
                                  : undefined
                              }
                            />
                          }
                          // 拖动大分类排序时立即收起，避免展开的小分类影响拖动位置。
                          collapseImmediately={draggingRoots}
                          disabled={isPending || draggingRoots}
                          dropTarget={isDropTarget}
                          expanded={
                            !draggingRoots &&
                            expansion.expandedIds.has(category.id)
                          }
                          icon={category.icon_name}
                          iconBackground={
                            transactionFlowColors[category.type].background
                          }
                          name={category.name}
                          onToggle={() => expansion.toggle(category.id)}
                        >
                          {childIds.length > 0 ? (
                            <SortableContext
                              items={[...childIds]}
                              strategy={verticalListSortingStrategy}
                            >
                              {childIds.map((childId) => {
                                const child = childById.get(childId);
                                return child ? (
                                  <SortableItem
                                    key={child.id}
                                    id={child.id}
                                    sx={childSortableSx}
                                  >
                                    {(childHandleProps) => (
                                      <CategoryRow
                                        canManageCategories={
                                          canManageCategories
                                        }
                                        category={child}
                                        handleProps={childHandleProps}
                                        onEdit={openEditor}
                                        sx={expandableGroupContentRowBleedSx}
                                      />
                                    )}
                                  </SortableItem>
                                ) : null;
                              })}
                            </SortableContext>
                          ) : (
                            <ExpandableGroupEmptyText>
                              {categoryPageMessages.childEmpty}
                            </ExpandableGroupEmptyText>
                          )}
                        </ExpandableGroupCard>
                      </CategoryParentDropZone>
                    )}
                  </SortableItem>
                );
              })}
            </DataItemCardList>
          )}
        </CategoryTreeDnd>
      )}

      <KeyboardAwareDialog
        fullWidth
        maxWidth="sm"
        onClose={requestCloseEditor}
        open={isEditorOpen}
        slotProps={{ transition: { onExited: resetEditor } }}
      >
        <DialogTitle>编辑分类</DialogTitle>
        <DialogContent dividers>
          {editingCategory ? (
            <Stack
              component="form"
              action={updateCategoryAction}
              id="category-edit-form"
              spacing={2.5}
              useFlexGap
            >
              <input
                name="categoryId"
                type="hidden"
                value={editingCategory.id}
              />
              <TextField
                autoComplete="off"
                fullWidth
                label="分类名称"
                name="name"
                onChange={(event) => setEditingName(event.target.value)}
                required
                slotProps={{ htmlInput: { maxLength: 100 } }}
                value={editingName}
              />
              <CategoryIconField
                onChange={setEditingIconName}
                value={editingIconName}
              />
              {canManageCategories &&
              editingCategory.parent_id &&
              !editingCategory.system_key ? (
                <CategoryMergeSection
                  categories={categories}
                  loadRecordCountsAction={loadRecordCountsAction}
                  mergeAction={mergeCategoryAction}
                  mergePending={mergePending}
                  mergeState={mergeState}
                  source={editingCategory}
                />
              ) : null}
            </Stack>
          ) : null}
        </DialogContent>
        <CategoryDialogActions
          disabled={!canManageCategories}
          pending={updatePending}
          pendingLabel={actionPendingMessages.save}
          form="category-edit-form"
          onCancel={requestCloseEditor}
          submitLabel="保存"
        >
          {editingCategory && canManageCategories ? (
            <Stack component="form" action={archiveCategoryAction}>
              <input
                name="categoryId"
                type="hidden"
                value={editingCategory.id}
              />
              <DestructiveSubmitButton
                confirmLabel={categoryArchiveConfirmMessages.confirm}
                description={categoryArchiveConfirmMessages.description}
                fullWidth
                label={categoryArchiveMessages.action}
                pending={archivePending}
                pendingLabel={actionPendingMessages.archive}
                startIcon={<ArchiveRoundedIcon />}
                state={archiveState}
                title={categoryArchiveConfirmMessages.title}
              />
            </Stack>
          ) : null}
        </CategoryDialogActions>
      </KeyboardAwareDialog>
      <UnsavedChangesDialog {...guard.dialogProps} />
    </Stack>
  );
}
