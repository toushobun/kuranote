"use client";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import ArchiveRoundedIcon from "@mui/icons-material/ArchiveRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import InsertChartOutlinedRoundedIcon from "@mui/icons-material/InsertChartOutlinedRounded";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Link from "next/link";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { EditIconButton } from "atoms/ui/EditIconButton/EditIconButton";
import { translate } from "i18n/translate";
import { categoryDetailHref } from "config/paths";
import { DestructiveSubmitButton } from "molecules/ui/DestructiveSubmitButton/DestructiveSubmitButton";
import { EmptyState } from "molecules/ui/EmptyState";
import { SearchNoResults } from "molecules/ui/SearchNoResults";
import {
  ExpandableGroupCard,
  ExpandableGroupEmptyText,
} from "molecules/ui/ExpandableGroupCard/ExpandableGroupCard";
import { useGroupExpansion } from "molecules/ui/ExpandableGroupCard/useGroupExpansion";
import { dataItemCardListRowInsetSx } from "molecules/ui/listRowInset";
import { SortableDragHandle } from "molecules/ui/SortableList/SortableDragHandle/SortableDragHandle";
import {
  SortableItem,
  type SortableHandleProps,
} from "molecules/ui/SortableList/SortableItem";
import { useListSelectionActive } from "organisms/listSelection/useListSelection";
import { designTokens } from "theme/theme";
import { touchTargetSx } from "theme/touchTarget";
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
import {
  getCategoryListHref,
  type CategoryListFilters,
} from "./CategoryListToolbar";
import { useCategoryList } from "./useCategoryList";
import {
  useCategoryEditFromUrl,
  type CategoryEditRequest,
} from "./useCategoryEditFromUrl";

type CategoryListProps = {
  archiveCategoryAction: CategoryAction;
  archivePending?: boolean;
  archiveState?: CategoryActionState;
  canManageCategories?: boolean;
  categories: CategoryTreeItem[];
  /** 从分类详情页的铅笔进来时要打开的编辑（#1528）。 */
  editRequest?: CategoryEditRequest;
  /** 顶部的支出/收入与搜索词（CategoryListToolbar 在页面顶部固定的一排里）。 */
  filters: Pick<CategoryListFilters, "searchQuery" | "selectedType">;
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

/**
 * 大分类标题行右侧：进分类详情（#1528）、编辑与拖动；编辑与拖动只给能管理的人。
 * 多选时都藏起来（#1327）。
 */
function CategoryGroupActions({
  canManage,
  category,
  detailHref,
  handleProps,
  onEdit,
}: {
  canManage: boolean;
  category: Category;
  detailHref: string;
  /** 不传时只能进详情（系统分类只读、不能排序）。 */
  handleProps?: SortableHandleProps;
  onEdit: (category: Category) => void;
}) {
  return (
    <>
      <IconButton
        aria-label={translate("spendingDetail.statisticsLabel", {
          name: category.name,
        })}
        component={Link}
        href={detailHref}
        size="small"
        sx={touchTargetSx}
      >
        <InsertChartOutlinedRoundedIcon fontSize="small" />
      </IconButton>
      {canManage && handleProps ? (
        <CategoryGroupEditActions
          category={category}
          handleProps={handleProps}
          onEdit={onEdit}
        />
      ) : null}
    </>
  );
}

function CategoryGroupEditActions({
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
      <EditIconButton
        aria-label={translate("category.page.editLabel", {
          name: category.name,
        })}
        icon={<EditRoundedIcon fontSize="small" />}
        onClick={() => onEdit(category)}
        size="small"
      />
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
          {translate("category.page.childCount", {
            count: String(category.children.length),
          })}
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

/**
 * 系统分类（特殊收入、手续费、税费、优惠抵扣等）：只读，固定排在最后，
 * 没有编辑和拖动，只能展开看小分类、进分类详情。
 */
function SystemCategoryGroups({
  canManage,
  categories,
  detailHrefOf,
  expandedIds,
  onToggle,
  selecting,
}: {
  canManage: boolean;
  categories: CategoryTreeItem[];
  detailHrefOf: (category: Category) => string;
  expandedIds: ReadonlySet<string>;
  onToggle: (id: string) => void;
  selecting: boolean;
}) {
  return (
    <Stack component="section" spacing={1}>
      <Typography
        color="textSecondary"
        component="h2"
        sx={{ fontWeight: 700, px: 1 }}
        variant="body2"
      >
        {translate("category.system.sectionTitle")}
      </Typography>
      <DataItemCardList>
        {categories.map((category) => (
          <ExpandableGroupCard
            actions={
              selecting ? null : (
                <CategoryGroupActions
                  canManage={canManage}
                  category={category}
                  detailHref={detailHrefOf(category)}
                  onEdit={() => {}}
                />
              )
            }
            caption={<CategoryGroupCaption category={category} />}
            expanded={expandedIds.has(category.id)}
            icon={category.icon_name}
            iconBackground={transactionFlowColors[category.type].background}
            key={category.id}
            name={category.name}
            onToggle={() => onToggle(category.id)}
          >
            {category.children.length > 0 ? (
              category.children.map((child) => (
                <CategoryRow
                  canManageCategories={canManage}
                  category={child}
                  detailHref={detailHrefOf(child)}
                  key={child.id}
                  onEdit={() => {}}
                />
              ))
            ) : (
              <ExpandableGroupEmptyText>
                {translate("category.page.childEmpty")}
              </ExpandableGroupEmptyText>
            )}
          </ExpandableGroupCard>
        ))}
      </DataItemCardList>
    </Stack>
  );
}

export function CategoryList({
  archiveCategoryAction,
  archivePending = false,
  archiveState = initialArchiveState,
  canManageCategories = true,
  categories,
  editRequest,
  filters,
  loadRecordCountsAction,
  mergeCategoryAction,
  mergePending = false,
  mergeState = initialArchiveState,
  ledgerId,
  moveCategoryAction,
  onMoveFeedback,
  onReorderError,
  reorderCategoryAction,
  updateCategoryAction,
  updatePending = false,
  updateState,
}: CategoryListProps) {
  const selecting = useListSelectionActive();
  const { selectedType } = filters;
  const listHref = getCategoryListHref(filters);
  const detailHrefOf = (category: Category) =>
    categoryDetailHref(category.id, listHref);
  const {
    closeEditor,
    editingCategory,
    editingIconName,
    editingName,
    isEditorOpen,
    isSearching,
    isPending,
    openEditor,
    editorDirty,
    resetEditor,
    setEditingIconName,
    setEditingName,
    submitCategoryMove,
    submitCategoryOrder,
    searchResults,
    visibleCategories,
  } = useCategoryList({
    ...filters,
    categories,
    moveCategoryAction,
    onMoveFeedback,
    onReorderError,
    reorderCategoryAction,
  });
  const expansion = useGroupExpansion(`categories:${ledgerId}`);
  const canEdit = canManageCategories && !selecting;
  // 系统分类只读、不能拖动，统一放在最后（#835 追加）。
  const userRoots = visibleCategories.filter(
    (category) => !category.system_key,
  );
  const systemRoots = visibleCategories.filter(
    (category) => category.system_key,
  );
  const childById = new Map(
    visibleCategories.flatMap((category) =>
      category.children.map((child) => [child.id, child] as const),
    ),
  );

  const editFromUrl = useCategoryEditFromUrl({
    categories,
    closeEditor,
    editRequest,
    openEditor,
  });

  const guard = useUnsavedChangesGuard({
    isDirty: editorDirty,
    saveFormId: "category-edit-form",
    layer: 0,
    active: isEditorOpen,
    onClose: editFromUrl.closeAndReturn,
  });
  const requestCloseEditor = guard.requestClose;
  useCategoryActionSuccess(updateState, editFromUrl.closeAndReturn);
  useCategoryActionSuccess(archiveState, editFromUrl.closeAndStay);
  useCategoryActionSuccess(mergeState, editFromUrl.closeAndStay);

  if (categories.length === 0) {
    return (
      <EmptyState title={translate("categoryUi.CategoryList.emptyTitle")} />
    );
  }

  return (
    <Stack spacing={2.5}>
      {isSearching ? (
        searchResults.length === 0 ? (
          <SearchNoResults />
        ) : (
          <DataItemCard
            data-testid="category-search-results"
            disablePadding
            sx={[{ py: 0.5 }, dataItemCardListRowInsetSx]}
          >
            {searchResults.map(({ child, parent }) => (
              <CategoryRow
                canManageCategories={canManageCategories}
                caption={parent.name}
                category={child}
                detailHref={detailHrefOf(child)}
                key={child.id}
                onEdit={openEditor}
              />
            ))}
          </DataItemCard>
        )
      ) : visibleCategories.length === 0 ? (
        <EmptyState
          title={translate("categoryUi.CategoryList.emptyTypeTitle", {
            type: translate(`transaction.flowLabels.${selectedType}`),
          })}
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
                  detailHref={detailHrefOf(child)}
                  handleProps={{}}
                  onEdit={() => {}}
                />
              </Box>
            ) : null;
          }}
          roots={userRoots}
        >
          {({ childIdsOf, draggingChildId, draggingRoots, dropParentId }) => (
            <DataItemCardList>
              {userRoots.map((category) => {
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
                            selecting ? null : (
                              <CategoryGroupActions
                                canManage={canEdit}
                                category={category}
                                detailHref={detailHrefOf(category)}
                                handleProps={handleProps}
                                onEdit={openEditor}
                              />
                            )
                          }
                          caption={
                            <CategoryGroupCaption
                              category={category}
                              dropHint={
                                isDropTarget
                                  ? translate("category.move.dropHint", {
                                      parentName: category.name,
                                    })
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
                                        detailHref={detailHrefOf(child)}
                                        handleProps={childHandleProps}
                                        onEdit={openEditor}
                                      />
                                    )}
                                  </SortableItem>
                                ) : null;
                              })}
                            </SortableContext>
                          ) : (
                            <ExpandableGroupEmptyText>
                              {translate("category.page.childEmpty")}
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

      {!isSearching && systemRoots.length > 0 ? (
        <SystemCategoryGroups
          canManage={canEdit}
          categories={systemRoots}
          detailHrefOf={detailHrefOf}
          expandedIds={expansion.expandedIds}
          onToggle={expansion.toggle}
          selecting={selecting}
        />
      ) : null}

      <KeyboardAwareDialog
        fullWidth
        maxWidth="sm"
        onClose={requestCloseEditor}
        open={isEditorOpen}
        slotProps={{ transition: { onExited: resetEditor } }}
      >
        <DialogTitle>
          {translate("categoryUi.CategoryList.editTitle")}
        </DialogTitle>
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
                label={translate("categoryUi.CategoryList.nameLabel")}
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
          pendingLabel={translate("actionPending.save")}
          form="category-edit-form"
          onCancel={requestCloseEditor}
          submitLabel={translate("categoryUi.CategoryList.save")}
        >
          {editingCategory && canManageCategories ? (
            <Stack component="form" action={archiveCategoryAction}>
              <input
                name="categoryId"
                type="hidden"
                value={editingCategory.id}
              />
              <DestructiveSubmitButton
                confirmLabel={translate("category.archiveConfirm.confirm")}
                fullWidth
                label={translate("category.archive.action")}
                pending={archivePending}
                pendingLabel={translate("actionPending.remove")}
                startIcon={<ArchiveRoundedIcon />}
                state={archiveState}
                title={translate("category.archiveConfirm.title")}
              />
            </Stack>
          ) : null}
        </CategoryDialogActions>
      </KeyboardAwareDialog>
      <UnsavedChangesDialog {...guard.dialogProps} />
    </Stack>
  );
}
