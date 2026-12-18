import { canManageMasterData } from "internal/ledger";
import type { CurrentLedgerRole } from "internal/ledger";
import type { CategoryData } from "internal/category/repository/categoryRepository";

type CategoryTreeItem = CategoryData & {
  children: CategoryData[];
};

function buildCategoryTree(categories: CategoryData[]): CategoryTreeItem[] {
  const roots: CategoryTreeItem[] = categories
    .filter((category) => category.parent_id === null)
    .map((category) => ({ ...category, children: [] }));
  const rootById = new Map(roots.map((category) => [category.id, category]));

  for (const category of categories) {
    if (category.parent_id === null) continue;
    rootById.get(category.parent_id)?.children.push(category);
  }

  return roots;
}

export function buildCategoriesView({
  categories,
  role,
}: {
  categories: CategoryData[];
  role: CurrentLedgerRole;
}) {
  const roots = buildCategoryTree(categories);

  return {
    canManageCategories: canManageMasterData(role),
    categories: roots,
    parentOptions: roots
      .filter((category) => !category.system_key)
      .map((category) => ({
        iconName: category.icon_name,
        id: category.id,
        name: category.name,
        type: category.type,
      })),
  };
}
