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

export function getNextCategorySortOrder(siblings: CategorySibling[]) {
  const maxSortOrder = Math.max(
    0,
    ...siblings.map((category) =>
      Number.isFinite(category.sortOrder) ? category.sortOrder : 0,
    ),
  );
  return maxSortOrder + 10;
}
