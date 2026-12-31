import { notFound } from "next/navigation";

import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { isUuid } from "utils/formData";

/** 全部分类（树形）；账户详情页的排行用它显示分类图标（#1528）。 */
export async function loadCategoriesView() {
  const [{ currentLedger, userId }, dependencies] = await Promise.all([
    requireCurrentUserAndLedger(),
    createServerRequestDependencies(),
  ]);
  return createRequestContainer(
    dependencies,
  ).category.service.getCategoriesView({ ledgerId: currentLedger.id, userId });
}

/**
 * 分类详情页（#1528）：这个分类（大分类带小分类、小分类带所属大分类）与全部分类。
 * 只读成员也能看。
 */
export async function loadCategoryDetailView(categoryId: string) {
  if (!isUuid(categoryId)) notFound();

  const view = await loadCategoriesView();

  const root = view.categories.find(({ id }) => id === categoryId);
  if (root) {
    return { ...view, category: root, parent: null };
  }
  for (const parent of view.categories) {
    const child = parent.children.find(({ id }) => id === categoryId);
    if (child) return { ...view, category: { ...child, children: [] }, parent };
  }
  notFound();
}
