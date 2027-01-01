"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { categoryEditParam } from "config/paths";
import type { Category, CategoryTreeItem } from "types/categories";

/** 分类详情页的铅笔（#1528）带来的编辑对象与编辑完回到的详情页。 */
export type CategoryEditRequest = {
  categoryId: string;
  returnTo: string | null;
};

function findCategory(categories: readonly CategoryTreeItem[], id: string) {
  for (const parent of categories) {
    if (parent.id === id) return parent;
    const child = parent.children.find((category) => category.id === id);
    if (child) return child;
  }
  return null;
}

/**
 * 从分类详情页进来时打开那个分类的编辑弹窗；保存或取消后回到详情页，
 * 删除 / 合并后分类已不在，留在分类管理。
 */
export function useCategoryEditFromUrl({
  categories,
  closeEditor,
  editRequest,
  openEditor,
}: {
  categories: readonly CategoryTreeItem[];
  closeEditor: () => void;
  editRequest?: CategoryEditRequest;
  openEditor: (category: Category) => void;
}) {
  const router = useRouter();
  const returnToRef = useRef<string | null>(null);
  const handledRef = useRef(false);
  // 保存成功的回调在渲染中调用，跳转放到 effect 里。
  const [returnTarget, setReturnTarget] = useState<string | null>(null);

  useEffect(() => {
    if (returnTarget) router.replace(returnTarget);
  }, [returnTarget, router]);

  useEffect(() => {
    if (!editRequest || handledRef.current) return;
    handledRef.current = true;
    // 刷新页面时不再自动打开。
    const url = new URL(window.location.href);
    url.searchParams.delete(categoryEditParam);
    url.searchParams.delete("returnTo");
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
    const category = findCategory(categories, editRequest.categoryId);
    if (!category) return;
    returnToRef.current = editRequest.returnTo;
    openEditor(category);
  }, [categories, editRequest, openEditor]);

  function closeAndReturn() {
    closeEditor();
    const returnTo = returnToRef.current;
    returnToRef.current = null;
    if (returnTo) setReturnTarget(returnTo);
  }

  function closeAndStay() {
    returnToRef.current = null;
    closeEditor();
  }

  return { closeAndReturn, closeAndStay };
}
