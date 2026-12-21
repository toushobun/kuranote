import type { Category, CategoryTreeItem } from "types/categories";
import { getMerchantNameSimilarityKey } from "utils/merchants";

export type CategoryMergeOption = {
  category: Category;
  parentName: string;
  similar: boolean;
};

export type CategoryMergeGroup = {
  options: CategoryMergeOption[];
  parentId: string;
  parentName: string;
};

/**
 * 可合并的对象：同类型、非系统的其他小分类，按大分类分组。
 * 名称写法相近（忽略大小写、空格、全半角与末尾数字）时标出。
 */
export function buildCategoryMergeGroups(
  categories: readonly CategoryTreeItem[],
  source: Category,
  keyword = "",
): CategoryMergeGroup[] {
  const sourceKey = getMerchantNameSimilarityKey(source.name);
  const normalizedKeyword = keyword.trim().toLowerCase();

  return categories
    .filter((root) => root.type === source.type && !root.system_key)
    .map((root) => ({
      options: root.children
        .filter(
          (child) =>
            child.id !== source.id &&
            !child.system_key &&
            child.name.toLowerCase().includes(normalizedKeyword),
        )
        .map((child) => ({
          category: child,
          parentName: root.name,
          similar: getMerchantNameSimilarityKey(child.name) === sourceKey,
        })),
      parentId: root.id,
      parentName: root.name,
    }))
    .filter((group) => group.options.length > 0);
}
