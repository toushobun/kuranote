import type { CategorySibling } from "internal/category/repository/categoryRepository";
function normalizeCategoryName(name: string) {
  return name.trim().toLowerCase();
}

export function hasDuplicateCategoryName(
  siblings: CategorySibling[],
  name: string,
  excludeCategoryId?: string,
) {
  const normalizedName = normalizeCategoryName(name);

  return siblings.some(
    (category) =>
      category.id !== excludeCategoryId &&
      normalizeCategoryName(category.name) === normalizedName,
  );
}

/** 新分类排在用户自己的分类最后；系统分类固定在更后面，不参与计算。 */
export function getNextCategorySortOrder(siblings: CategorySibling[]) {
  const maxSortOrder = Math.max(
    0,
    ...siblings
      .filter((category) => !category.systemKey)
      .map((category) =>
        Number.isFinite(category.sortOrder) ? category.sortOrder : 0,
      ),
  );
  return maxSortOrder + 10;
}
