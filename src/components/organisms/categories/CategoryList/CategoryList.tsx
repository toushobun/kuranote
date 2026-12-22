"use client";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";

import { rectSortingStrategy, SortableContext } from "@dnd-kit/sortable";
import ArchiveRoundedIcon from "@mui/icons-material/ArchiveRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { SoftCard } from "atoms/ui/SoftCard";
import {
  categoryArchiveConfirmMessages,
  categoryArchiveMessages,
  categoryMoveMessages,
  categorySearchMessages,
  categorySystemMessages,
} from "config/categoryMessages";
import { actionPendingMessages } from "config/actionPendingMessages";
import { DestructiveSubmitButton } from "molecules/ui/DestructiveSubmitButton/DestructiveSubmitButton";
import { EmptyState } from "molecules/ui/EmptyState";
import {
  SortableItem,
  type SortableHandleProps,
} from "molecules/ui/SortableList/SortableItem";
import { actionHoverInteractionSx } from "theme/actionHoverSx";
import { designTokens } from "theme/theme";
import type {
  CategoryAction,
  CategoryActionState,
  CategoryRecordCountsLoadAction,
  CategoryReorderAction,
  Category,
  CategoryTreeItem,
} from "types/categories";
import type { TransactionType } from "types/transactions";

import {
  CategoryChip,
  CategoryItemActions,
} from "../CategoryChip/CategoryChip";
import { CategoryDialogActions } from "../CategoryDialogActions/CategoryDialogActions";
import { CategoryIconField } from "../CategoryIconField/CategoryIconField";
import { CategoryMergeSection } from "../CategoryMergeSection/CategoryMergeSection";
import { useCategoryActionSuccess } from "../useCategoryActionSuccess";
import { CategoryParentDropZone, CategoryTreeDnd } from "./CategoryTreeDnd";
import { useCategoryList } from "./useCategoryList";
import { KuraItemIcon } from "atoms/icons";

type CategoryListProps = {
  archiveCategoryAction: CategoryAction;
  archivePending?: boolean;
  archiveState?: CategoryActionState;
  canManageCategories?: boolean;
  categories: CategoryTreeItem[];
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

type CategoryRowItemProps = {
  canManageCategories: boolean;
  category: Category;
  childCount?: number;
  /** 拖动小分类悬停时代替「N 个小分类」显示。 */
  dropHint?: string;
  expanded?: boolean;
  isPending: boolean;
  isExpansionForced: boolean;
  handleProps: SortableHandleProps;
  onEdit: (category: Category) => void;
  onToggle: () => void;
};

function CategoryRowItem({
  canManageCategories,
  category,
  childCount,
  dropHint,
  expanded = false,
  isPending,
  isExpansionForced,
  handleProps,
  onEdit,
  onToggle,
}: CategoryRowItemProps) {
  const displayName = category.name;

  return (
    <Box data-category-row-id={category.id}>
      <Stack direction="row" sx={{ alignItems: "center" }}>
        <ButtonBase
          aria-expanded={expanded}
          aria-label={`${expanded ? "收起" : "展开"}${displayName}`}
          disabled={isPending || isExpansionForced}
          onClick={onToggle}
          sx={[categoryRowToggleSx, actionHoverInteractionSx]}
          type="button"
        >
          <KeyboardArrowRightRoundedIcon
            aria-hidden="true"
            sx={categoryRowArrowSx(expanded)}
          />

          <Box
            aria-hidden="true"
            data-testid="category-list-icon"
            sx={{
              alignItems: "center",
              bgcolor: "var(--user-theme-icon-badge-bg)",
              borderRadius: `${designTokens.radius.sm}px`,
              display: "flex",
              flexShrink: 0,
              fontSize: "1.35rem",
              height: 38,
              justifyContent: "center",
              width: 38,
            }}
          >
            <KuraItemIcon name={category.icon_name} />
          </Box>

          <Box sx={{ flex: 1, minWidth: 0, pl: { xs: 0.75, sm: 0.25 } }}>
            <Typography
              noWrap
              sx={{
                fontSize: { xs: 16, sm: 17 },
                fontWeight: 800,
                lineHeight: 1.4,
              }}
            >
              {displayName}
            </Typography>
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
            ) : childCount !== undefined ? (
              <Typography
                color="textSecondary"
                sx={{ lineHeight: 1.4 }}
                variant="body2"
              >
                {childCount} 个小分类
              </Typography>
            ) : null}
          </Box>
        </ButtonBase>

        <CategoryItemActions
          canManageCategories={canManageCategories}
          category={category}
          handleProps={handleProps}
          onEdit={onEdit}
        />
      </Stack>
    </Box>
  );
}

// 拖动小分类时跟手的是 DragOverlay，原位置留一个半透明占位。
const childSortableSx = {
  display: "inline-flex",
  width: "auto",
  "&[data-dragging]": { boxShadow: "none", opacity: 0.4 },
} as const;

const categoryRowToggleSx = {
  alignItems: "center",
  borderRadius: `${designTokens.radius.sm}px`,
  color: "text.primary",
  display: "flex",
  flex: 1,
  gap: { xs: 0.5, sm: 1 },
  justifyContent: "flex-start",
  minHeight: designTokens.size.listRowMinHeight,
  minWidth: 0,
  py: 0.5,
  textAlign: "left",
} as const;

// 箭头随展开状态旋转，时长与折叠动画一致。
function categoryRowArrowSx(expanded: boolean) {
  return {
    color: "text.secondary",
    flexShrink: 0,
    mx: 0.5,
    transform: expanded ? "rotate(90deg)" : "rotate(0deg)",
    transition: `transform ${designTokens.motion.collapse}ms ease`,
    ".Mui-disabled &": { color: "text.disabled" },
    "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  } as const;
}

function CategorySection({
  children,
  dropTarget = false,
}: {
  children: ReactNode;
  /** 小分类正悬停在这个收起的大分类上：虚线高亮。 */
  dropTarget?: boolean;
}) {
  // 行本身带有最小高度与上下内边距，卡片只保留左右内边距。
  return (
    <DataItemCard
      data-drop-target={dropTarget || undefined}
      disablePadding
      sx={{
        overflow: "hidden",
        px: dataItemCardPadding,
        ...(dropTarget && {
          bgcolor: "action.hover",
          outline: "2px dashed",
          outlineColor: "primary.main",
        }),
      }}
    >
      {children}
    </DataItemCard>
  );
}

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
  moveCategoryAction,
  onMoveFeedback,
  onReorderError,
  reorderCategoryAction,
  updateCategoryAction,
  updatePending = false,
  updateState,
}: CategoryListProps) {
  const {
    closeEditor,
    editingCategory,
    editingIconName,
    editingName,
    renderedExpandedIds,
    forcedExpandedIds,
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
    toggleCategory,
    visibleCategories,
  } = useCategoryList({
    categories,
    moveCategoryAction,
    onMoveFeedback,
    onReorderError,
    reorderCategoryAction,
  });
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

  if (categories.length === 0) {
    return (
      <EmptyState
        title="还没有分类"
        description={
          canManageCategories
            ? "先新增一个大分类，再在它下面新增小分类。"
            : "当前账本还没有可查看的分类。"
        }
      />
    );
  }

  return (
    <Stack spacing={2.5}>
      <SoftCard sx={{ borderRadius: `${designTokens.radius.full}px`, p: 0 }}>
        <TextField
          fullWidth
          placeholder={categorySearchMessages.placeholder}
          size="small"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          slotProps={{
            htmlInput: { "aria-label": categorySearchMessages.placeholder },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon color="action" />
                </InputAdornment>
              ),
            },
          }}
          sx={{
            "& .MuiOutlinedInput-notchedOutline": { border: 0 },
            "& .MuiOutlinedInput-root": {
              borderRadius: `${designTokens.radius.full}px`,
              px: 0.75,
            },
          }}
        />
      </SoftCard>
      <Tabs
        aria-label="分类类型"
        onChange={(_, value: TransactionType) => setSelectedType(value)}
        sx={{
          bgcolor: "var(--user-theme-segment-bg)",
          borderRadius: `${designTokens.radius.full}px`,
          minHeight: 48,
          p: 0.5,
          "& .MuiTab-root": {
            borderRadius: `${designTokens.radius.full}px`,
            minHeight: 40,
            textTransform: "none",
          },
          "& .Mui-selected": {
            bgcolor: "var(--user-theme-segment-selected-bg)",
            color: "var(--user-theme-segment-selected-text) !important",
          },
          "& .MuiTabs-indicator": { display: "none" },
        }}
        value={selectedType}
        variant="fullWidth"
      >
        <Tab label="支出分类" value="expense" />
        <Tab label="收入分类" value="income" />
      </Tabs>

      {visibleCategories.length === 0 ? (
        <EmptyState
          title={
            isSearching
              ? categorySearchMessages.emptyTitle
              : `还没有${selectedType === "expense" ? "支出" : "收入"}分类`
          }
          description={
            isSearching
              ? categorySearchMessages.emptyDescription
              : "新增分类后会显示在这里。"
          }
        />
      ) : (
        <CategoryTreeDnd
          key={selectedType}
          disabled={isPending || isSearching || !canManageCategories}
          expandedIds={renderedExpandedIds}
          onMoveChild={submitCategoryMove}
          onReorderChildren={(parentId, ids) =>
            submitCategoryOrder(ids, parentId, selectedType)
          }
          onReorderRoots={(ids) => submitCategoryOrder(ids, null, selectedType)}
          renderChildOverlay={(childId) => {
            const child = childById.get(childId);
            return child ? (
              <CategoryChip
                canManageCategories={canManageCategories}
                category={child}
                handleProps={{}}
                onEdit={() => {}}
              />
            ) : null;
          }}
          roots={visibleCategories}
        >
          {({ childIdsOf, draggingChildId, draggingRoots, dropParentId }) => (
            <DataItemCardList>
              {visibleCategories.map((category) => {
                const expanded =
                  !draggingRoots && renderedExpandedIds.has(category.id);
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
                        <CategorySection dropTarget={isDropTarget}>
                          <CategoryRowItem
                            canManageCategories={canManageCategories}
                            category={category}
                            childCount={category.children.length}
                            dropHint={
                              isDropTarget
                                ? categoryMoveMessages.dropHint(category.name)
                                : undefined
                            }
                            expanded={expanded}
                            isExpansionForced={forcedExpandedIds.has(
                              category.id,
                            )}
                            isPending={isPending || draggingRoots}
                            handleProps={handleProps}
                            onEdit={openEditor}
                            onToggle={() => toggleCategory(category.id)}
                          />
                          <Collapse
                            in={expanded}
                            // 拖动大分类排序时立即收起，避免动画影响拖动位置计算
                            timeout={
                              draggingRoots ? 0 : designTokens.motion.collapse
                            }
                            unmountOnExit
                          >
                            {childIds.length > 0 ? (
                              <SortableContext
                                items={[...childIds]}
                                strategy={rectSortingStrategy}
                              >
                                <Box
                                  data-testid="category-chip-list"
                                  sx={{
                                    borderTop: 1,
                                    borderColor: "divider",
                                    display: "flex",
                                    flexWrap: "wrap",
                                    gap: 1,
                                    py: 1.5,
                                  }}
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
                                          <CategoryChip
                                            canManageCategories={
                                              canManageCategories
                                            }
                                            category={child}
                                            handleProps={childHandleProps}
                                            onEdit={openEditor}
                                          />
                                        )}
                                      </SortableItem>
                                    ) : null;
                                  })}
                                </Box>
                              </SortableContext>
                            ) : (
                              <Typography
                                color="textSecondary"
                                sx={{
                                  borderTop: 1,
                                  borderColor: "divider",
                                  px: 2,
                                  py: 2,
                                }}
                                variant="body2"
                              >
                                还没有小分类。记账时只能选择小分类。
                              </Typography>
                            )}
                          </Collapse>
                        </CategorySection>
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
