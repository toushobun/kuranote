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
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingIconName, setEditingIconName] =
    useState<string>(defaultCategoryIcon);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const keyword = searchQuery.trim().toLowerCase();
  const isSearching = keyword.length > 0;
  const visibleCategories = orderedCategories.filter(
    (category) => category.type === selectedType,
  );
  // 搜索时不分组，平铺命中的小分类：小分类名或所属大分类名命中都算。
  const searchResults = isSearching
    ? visibleCategories.flatMap((parent) => {
        const parentMatches = parent.name.toLowerCase().includes(keyword);
        return parent.children
          .filter(
            (child) =>
              parentMatches || child.name.toLowerCase().includes(keyword),
          )
          .map((child) => ({ child, parent }));
      })
    : [];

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

  return {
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
  };
}
