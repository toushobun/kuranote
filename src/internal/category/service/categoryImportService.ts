import { categoryIconOptions, defaultCategoryIcon } from "config/categoryIcons";
import { matchKuraItemIconByName } from "utils/kuraItemIconMatch";
import type { CategoryType } from "internal/category/entity/categoryType";
import type {
  ActiveCategorySummary,
  CategoryService,
} from "internal/category/service/categoryService";

export type CategoryImportEntry = {
  id: string;
  name: string;
  parentId: string | null;
  type: CategoryType;
  systemKey?: ActiveCategorySummary["system_key"];
};

export interface CategoryImportService {
  createCategory(input: {
    ledgerId: string;
    name: string;
    parentId: string | null;
    type: CategoryType;
    userId: string;
  }): Promise<{ categoryId: string }>;
  listCategories(input: {
    ledgerId: string;
    userId: string;
  }): Promise<CategoryImportEntry[]>;
}

/** 数据导入模块只依赖这一层窄接口，不直接接触 Category Repository。 */
export function createCategoryImportService(
  service: CategoryService,
): CategoryImportService {
  async function listCategories(input: {
    ledgerId: string;
    userId: string;
  }): Promise<CategoryImportEntry[]> {
    return (
      await service.listActiveSummaries({ ...input, includeSystem: true })
    ).map((category) => ({
      id: category.id,
      name: category.name,
      parentId: category.parent_id,
      type: category.type,
      ...(category.system_key ? { systemKey: category.system_key } : {}),
    }));
  }

  return {
    async createCategory({ ledgerId, name, parentId, type, userId }) {
      const categoryId = await service.create({
        iconName: matchKuraItemIconByName(
          name,
          categoryIconOptions,
          defaultCategoryIcon,
        ),
        ledgerId,
        name,
        parentId,
        type,
        userId,
      });

      return { categoryId };
    },
    listCategories,
  };
}
