"use client";

import { useState } from "react";

import {
  orderItemsByIds,
  useOptimisticReorder,
} from "molecules/ui/SortableList/useOptimisticReorder";
import { defaultCategoryIcon } from "config/categoryIcons";
import { categoryErrorCodes, categoryErrorMessages } from "internal/category";
import { categoryMoveMessages } from "config/categoryMessages";
import type {
  CategoryActionState,
  CategoryReorderAction,
  Category,
  CategoryTreeItem,
} from "types/categories";
import type { TransactionType } from "types/transactions";

type UseCategoryListParams = {
  categories: CategoryTreeItem[];
  moveCategoryAction: CategoryReorderAction;
  /** 跨大分类移动的结果（成功提示或失败原因）。 */
  onMoveFeedback: (state: CategoryActionState) => void;
  onReorderError: (state: CategoryActionState) => void;
  reorderCategoryAction: CategoryReorderAction;
};

/** 小分类移到其他大分类：从原大分类拿出，按 orderedIds 排进目标大分类。 */
export function applyCategoryMove(
  categories: CategoryTreeItem[],
  childId: string,
  parentId: string,
  orderedIds: string[],
) {
  const child = categories
    .flatMap((category) => category.children)
    .find((category) => category.id === childId);
  if (!child) return categories;

  return categories.map((category) => {
    if (category.id === parentId) {
      return {
        ...category,
        children: orderItemsByIds(
          [...category.children, { ...child, parent_id: parentId }],
          orderedIds,
        ),
      };
    }
    return category.id === child.parent_id
      ? {
          ...category,
          children: category.children.filter(({ id }) => id !== childId),
        }
      : category;
  });
}

function applyCategoryOrder(
  categories: CategoryTreeItem[],
  orderedIds: string[],
  parentId: string | null,
  type: TransactionType,
) {
  if (parentId === null) {
    const orderedRoots = orderItemsByIds(
      categories.filter((category) => category.type === type),
      orderedIds,
    );
    let orderedIndex = 0;

    return categories.map((category) =>
      category.type === type
        ? (orderedRoots[orderedIndex++] ?? category)
        : category,
    );
  }

  return categories.map((category) =>
    category.id === parentId
      ? {
          ...category,
          children: orderItemsByIds(category.children, orderedIds),
        }
      : category,
  );
}

export function useCategoryList({
  categories,
  moveCategoryAction,
  onMoveFeedback,
  onReorderError,
  reorderCategoryAction,
}: UseCategoryListParams) {
  const {
    orderedItems: orderedCategories,
    isPending,
    submitOrder: reorder,
  } = useOptimisticReorder({
    items: categories,
    action: reorderCategoryAction,
    onError: onReorderError,
    fallbackMessage: "分类排序保存失败，请稍后重试。",
  });
  const [selectedType, setSelectedType] = useState<TransactionType>("expense");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingIconName, setEditingIconName] =
    useState<string>(defaultCategoryIcon);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const keyword = searchQuery.trim().toLowerCase();
  const isSearching = keyword.length > 0;
  const renderedExpandedIds = new Set(expandedIds);
  const forcedExpandedIds = new Set<string>();
  const matchesName = (category: Category) =>
    category.name.toLowerCase().includes(keyword);
  const visibleCategories = orderedCategories
    .filter((category) => category.type === selectedType)
    .flatMap((category) => {
      if (!isSearching) return [category];
      const children = category.children.filter(matchesName);
      if (children.length > 0) {
        forcedExpandedIds.add(category.id);
        renderedExpandedIds.add(category.id);
      }
      if (matchesName(category)) return [category];
      return children.length > 0 ? [{ ...category, children }] : [];
    });

  function submitCategoryOrder(
    orderedIds: string[],
    parentId: string | null,
    type: TransactionType,
  ) {
    if (isPending || isSearching) return;
    const formData = new FormData();
    formData.set("categoryIds", JSON.stringify(orderedIds));
    formData.set("parentId", parentId ?? "");
    formData.set("type", type);

    reorder(formData, (items) =>
      applyCategoryOrder(items, orderedIds, parentId, type),
    );
  }

  function submitCategoryMove(
    childId: string,
    parentId: string,
    orderedIds: string[],
  ) {
    if (isPending || isSearching) return;
    const child = orderedCategories
      .flatMap((category) => category.children)
      .find((category) => category.id === childId);
    const parent = orderedCategories.find(({ id }) => id === parentId);
    if (!child || !parent) return;

    const formData = new FormData();
    formData.set("categoryId", childId);
    formData.set("categoryIds", JSON.stringify(orderedIds));
    formData.set("parentId", parentId);

    reorder(
      formData,
      (items) => applyCategoryMove(items, childId, parentId, orderedIds),
      {
        action: moveCategoryAction,
        fallbackMessage: categoryErrorMessages[categoryErrorCodes.moveFailed],
        onError: onMoveFeedback,
        onSuccess: () =>
          onMoveFeedback({
            success: categoryMoveMessages.moved(child.name, parent.name),
          }),
      },
    );
  }

  function openEditor(category: Category) {
    setEditingCategory(category);
    setEditingName(category.name);
    setEditingIconName(category.icon_name ?? defaultCategoryIcon);
    setIsEditorOpen(true);
  }

  function closeEditor() {
    setIsEditorOpen(false);
  }

  const originalName = editingCategory ? editingCategory.name : "";
  const originalIconName = editingCategory?.icon_name ?? defaultCategoryIcon;
  const editorDirty =
    editingCategory !== null &&
    (editingName !== originalName || editingIconName !== originalIconName);

  function resetEditor() {
    setEditingCategory(null);
    setEditingName("");
    setEditingIconName(defaultCategoryIcon);
  }

  function toggleCategory(categoryId: string) {
    if (forcedExpandedIds.has(categoryId)) return;
    setExpandedIds((current) => {
      const next = new Set(current);

      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);

      return next;
    });
  }

  return {
    closeEditor,
    editingCategory,
    editingIconName,
    editingName,
    expandedIds,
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
  };
}
