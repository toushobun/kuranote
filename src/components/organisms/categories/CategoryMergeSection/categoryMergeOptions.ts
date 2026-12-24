import type { Category, CategoryTreeItem } from "types/categories";
import { getMerchantNameSimilarityKey } from "utils/merchants";

export type CategoryMergeOption = {
  category: Category;
  parentName: string;
};

export type CategoryMergeGroup = {
  options: CategoryMergeOption[];
  parentId: string;
  parentName: string;
};

export type CategoryMergeChoices = {
  /** 其余小分类，按大分类分组。 */
  groups: CategoryMergeGroup[];
  /** 名称写法相近的小分类，排在最前面，不再出现在下面的分组里。 */
  similar: CategoryMergeOption[];
};

/**
 * 可合并的对象：同类型、非系统的其他小分类。
 * 名称写法相近（忽略大小写、空格、全半角与末尾数字）的单独排最前，其余按大分类分组。
 */
export function buildCategoryMergeChoices(
  categories: readonly CategoryTreeItem[],
  source: Category,
  keyword = "",
): CategoryMergeChoices {
  const sourceKey = getMerchantNameSimilarityKey(source.name);
  const normalizedKeyword = keyword.trim().toLowerCase();
  const similar: CategoryMergeOption[] = [];

  const groups = categories
    .filter((root) => root.type === source.type && !root.system_key)
    .map((root) => {
      const options: CategoryMergeOption[] = [];
      for (const child of root.children) {
        if (
          child.id === source.id ||
          child.system_key ||
          !child.name.toLowerCase().includes(normalizedKeyword)
        ) {
          continue;
        }
        const option = { category: child, parentName: root.name };
        if (getMerchantNameSimilarityKey(child.name) === sourceKey) {
          similar.push(option);
        } else {
          options.push(option);
        }
      }
      return { options, parentId: root.id, parentName: root.name };
    })
    .filter((group) => group.options.length > 0);

  return { groups, similar };
}
