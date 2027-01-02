import { canManageMasterData } from "internal/ledger";
import type { BatchArchiveSummary } from "internal/shared/entity/batchArchive";
import {
  categoryErrorCodes,
  categoryErrorMessages,
} from "internal/category/errors";
import type {
  CategoryData,
  CategoryRepository,
  CategoryScope,
  CategorySummary,
} from "internal/category/repository/categoryRepository";
import { buildCategoriesView } from "internal/category/service/read/categoriesView";
import {
  getNextCategorySortOrder,
  hasDuplicateCategoryName,
} from "internal/category/service/read/categorySiblings";
import {
  requireActiveLedgerMemberRole,
  type LedgerAccessService,
} from "internal/ledger";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import { localeMessages } from "i18n/server/localeMessages";

/** 收入的系统分类名，任何语言下的写法都不能给用户分类用（#1148）。 */
const systemReservedNames = new Set(
  Object.values(localeMessages).flatMap(({ category: { systemNames } }) => [
    systemNames.special_income,
    systemNames.refund,
    systemNames.reimbursement,
  ]),
);

function requireOrdinaryCategoryName(name: string) {
  if (systemReservedNames.has(name.trim())) {
    throw new ValidationError(
      categoryErrorCodes.nameReserved,
      categoryErrorMessages[categoryErrorCodes.nameReserved],
    );
  }
}

function requireEditableCategory(systemKey: string | null | undefined) {
  if (systemKey) {
    throw new ValidationError(
      categoryErrorCodes.systemLocked,
      categoryErrorMessages[categoryErrorCodes.systemLocked],
    );
  }
}

export type CategoriesView = ReturnType<typeof buildCategoriesView>;

export type CreateCategoryInput = CategoryScope & {
  iconName: string;
  name: string;
  userId: string;
};

export type UpdateCategoryInput = {
  categoryId: string;
  iconName: string;
  ledgerId: string;
  name: string;
  userId: string;
};

export type ArchiveCategoryInput = {
  categoryId: string;
  ledgerId: string;
  userId: string;
};

export type ReorderCategoriesInput = CategoryScope & {
  categoryIds: string[];
  userId: string;
};

export type MoveCategoryInput = {
  categoryId: string;
  categoryIds: string[];
  ledgerId: string;
  parentId: string;
  userId: string;
};

export type MergeCategoriesInput = {
  keepCategoryId: string;
  ledgerId: string;
  removeCategoryId: string;
  userId: string;
};

export type CategoryServiceDependencies = {
  categoryRepository: CategoryRepository;
  ledgerAccessService: LedgerAccessService;
};

/** Transaction 等其他模块只依赖此窄查询接口。 */
export interface CategoryQueryService {
  findSummariesByIds(input: {
    categoryIds: string[];
    ledgerId: string;
    userId: string;
  }): Promise<CategorySummary[]>;
  /** 交易表单的分类候选，含图标。 */
  listActiveSummaries(input: {
    includeSystem?: boolean;
    ledgerId: string;
    userId: string;
  }): Promise<ActiveCategorySummary[]>;
}

export type ActiveCategorySummary = CategorySummary &
  Pick<CategoryData, "icon_name" | "system_key">;

export interface CategoryService extends CategoryQueryService {
  archive(input: ArchiveCategoryInput): Promise<void>;
  /** 多选删除小分类（#1327）：系统分类、大分类、已经被删除的跳过并计数。 */
  archiveMany(input: {
    categoryIds: string[];
    ledgerId: string;
    userId: string;
  }): Promise<BatchArchiveSummary>;
  create(input: CreateCategoryInput): Promise<string>;
  getCategoriesView(input: {
    ledgerId: string;
    userId: string;
  }): Promise<CategoriesView>;
  /** 合并小分类选择对象时显示的各小分类有效记录笔数。 */
  listRecordCounts(input: {
    ledgerId: string;
    userId: string;
  }): Promise<Record<string, number>>;
  merge(input: MergeCategoriesInput): Promise<void>;
  moveToParent(input: MoveCategoryInput): Promise<void>;
  reorder(input: ReorderCategoriesInput): Promise<void>;
  update(input: UpdateCategoryInput): Promise<void>;
}

function repositoryError(
  code:
    | typeof categoryErrorCodes.archiveFailed
    | typeof categoryErrorCodes.createFailed
    | typeof categoryErrorCodes.reorderFailed
    | typeof categoryErrorCodes.updateFailed,
) {
  return new RepositoryError(code, categoryErrorMessages[code]);
}

function conflictError(
  code:
    | typeof categoryErrorCodes.archiveFailed
    | typeof categoryErrorCodes.updateFailed,
) {
  return new ConflictError(code, categoryErrorMessages[code]);
}

async function withOperationError<T>(
  code:
    | typeof categoryErrorCodes.archiveFailed
    | typeof categoryErrorCodes.createFailed
    | typeof categoryErrorCodes.reorderFailed
    | typeof categoryErrorCodes.updateFailed,
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof RepositoryError) {
      throw repositoryError(code);
    }
    throw error;
  }
}

/**
 * Category 模块 UseCase。权限、账本归属、父子层级与状态校验在这里
 * 独立成立，不假设调用方一定经过 Router middleware。
 */
export function createCategoryService({
  categoryRepository,
  ledgerAccessService,
}: CategoryServiceDependencies): CategoryService {
  async function requireActiveMemberRole(ledgerId: string, userId: string) {
    return requireActiveLedgerMemberRole(ledgerAccessService, {
      ledgerId,
      userId,
    });
  }

  async function requireManagePermission(ledgerId: string, userId: string) {
    const role = await requireActiveMemberRole(ledgerId, userId);

    if (!canManageMasterData(role)) {
      throw new AuthorizationError(
        categoryErrorCodes.permissionDenied,
        categoryErrorMessages[categoryErrorCodes.permissionDenied],
      );
    }
  }

  async function listSiblingsOrThrow(
    scope: CategoryScope,
    operation:
      | typeof categoryErrorCodes.createFailed
      | typeof categoryErrorCodes.updateFailed,
  ) {
    try {
      return await categoryRepository.listActiveSiblings(scope);
    } catch (error) {
      if (error instanceof RepositoryError) {
        throw repositoryError(operation);
      }
      throw error;
    }
  }

  return {
    async archive({ categoryId, ledgerId, userId }) {
      await requireManagePermission(ledgerId, userId);

      const category = await withOperationError(
        categoryErrorCodes.archiveFailed,
        () => categoryRepository.findActiveById({ categoryId, ledgerId }),
      );

      if (!category) {
        throw new NotFoundError(
          categoryErrorCodes.categoryInvalid,
          categoryErrorMessages[categoryErrorCodes.categoryInvalid],
        );
      }

      requireEditableCategory(category.systemKey);

      const archivedCount = await withOperationError(
        categoryErrorCodes.archiveFailed,
        () =>
          categoryRepository.archive({
            archivedAt: new Date().toISOString(),
            archivedBy: userId,
            categoryIds: [categoryId],
            includeChildren: category.parentId === null,
            ledgerId,
          }),
      );

      if (archivedCount === 0) {
        throw conflictError(categoryErrorCodes.archiveFailed);
      }
    },

    async archiveMany({ categoryIds, ledgerId, userId }) {
      await requireManagePermission(ledgerId, userId);

      const archivableIds = (
        await withOperationError(categoryErrorCodes.archiveFailed, () =>
          categoryRepository.findActiveByIds({ categoryIds, ledgerId }),
        )
      )
        .filter((category) => category.parentId !== null && !category.systemKey)
        .map((category) => category.id);
      const deletedCount =
        archivableIds.length === 0
          ? 0
          : await withOperationError(categoryErrorCodes.archiveFailed, () =>
              categoryRepository.archive({
                archivedAt: new Date().toISOString(),
                archivedBy: userId,
                categoryIds: archivableIds,
                includeChildren: false,
                ledgerId,
              }),
            );

      return {
        deletedCount,
        skippedCount: categoryIds.length - deletedCount,
      };
    },

    async create(input) {
      await requireManagePermission(input.ledgerId, input.userId);
      requireOrdinaryCategoryName(input.name);

      if (input.parentId !== null) {
        const parent = await withOperationError(
          categoryErrorCodes.createFailed,
          () =>
            categoryRepository.findActiveRootById({
              categoryId: input.parentId as string,
              ledgerId: input.ledgerId,
              type: input.type,
            }),
        );

        if (!parent) {
          throw new ValidationError(
            categoryErrorCodes.parentInvalid,
            categoryErrorMessages[categoryErrorCodes.parentInvalid],
          );
        }
        if (parent.systemKey) {
          throw new ValidationError(
            categoryErrorCodes.systemParentLocked,
            categoryErrorMessages[categoryErrorCodes.systemParentLocked],
          );
        }
      }

      const siblings = await listSiblingsOrThrow(
        input,
        categoryErrorCodes.createFailed,
      );
      if (hasDuplicateCategoryName(siblings, input.name)) {
        throw new ConflictError(
          categoryErrorCodes.createFailed,
          categoryErrorMessages[categoryErrorCodes.createFailed],
        );
      }

      return withOperationError(categoryErrorCodes.createFailed, () =>
        categoryRepository.insert({
          createdBy: input.userId,
          iconName: input.iconName,
          ledgerId: input.ledgerId,
          name: input.name.trim(),
          parentId: input.parentId,
          sortOrder: getNextCategorySortOrder(siblings),
          type: input.type,
        }),
      );
    },

    async findSummariesByIds({ categoryIds, ledgerId, userId }) {
      await requireActiveMemberRole(ledgerId, userId);
      return categoryRepository.findByIdsWithParents(ledgerId, categoryIds);
    },

    async getCategoriesView({ ledgerId, userId }) {
      const role = await requireActiveMemberRole(ledgerId, userId);
      const categories =
        await categoryRepository.findActiveByLedgerId(ledgerId);
      return buildCategoriesView({ categories, role });
    },

    async listActiveSummaries({ includeSystem = false, ledgerId, userId }) {
      await requireActiveMemberRole(ledgerId, userId);
      return (await categoryRepository.findActiveByLedgerId(ledgerId))
        .filter((category) => includeSystem || !category.system_key)
        .map(({ icon_name, id, name, parent_id, system_key, type }) => ({
          icon_name,
          id,
          name,
          parent_id,
          ...(system_key ? { system_key } : {}),
          type,
        }));
    },

    async listRecordCounts({ ledgerId, userId }) {
      await requireManagePermission(ledgerId, userId);
      return categoryRepository.listRecordCounts(ledgerId);
    },

    async merge({ keepCategoryId, ledgerId, removeCategoryId, userId }) {
      await requireManagePermission(ledgerId, userId);
      const merged = await categoryRepository.merge({
        keepCategoryId,
        ledgerId,
        removeCategoryId,
      });
      // 有一边已被归档或移成大分类等：列表已过期，请用户刷新。
      if (!merged) {
        throw new ConflictError(
          categoryErrorCodes.mergeConflict,
          categoryErrorMessages[categoryErrorCodes.mergeConflict],
        );
      }
    },

    async moveToParent({
      categoryId,
      categoryIds,
      ledgerId,
      parentId,
      userId,
    }) {
      await requireManagePermission(ledgerId, userId);
      await categoryRepository.moveToParent({
        categoryId,
        categoryIds,
        ledgerId,
        parentId,
      });
    },

    async reorder(input) {
      await requireManagePermission(input.ledgerId, input.userId);
      await withOperationError(categoryErrorCodes.reorderFailed, () =>
        categoryRepository.reorder({
          categoryIds: input.categoryIds,
          ledgerId: input.ledgerId,
          parentId: input.parentId,
          type: input.type,
        }),
      );
    },

    async update({ categoryId, iconName, ledgerId, name, userId }) {
      await requireManagePermission(ledgerId, userId);

      const category = await withOperationError(
        categoryErrorCodes.updateFailed,
        () => categoryRepository.findActiveById({ categoryId, ledgerId }),
      );

      if (!category) {
        throw new NotFoundError(
          categoryErrorCodes.categoryInvalid,
          categoryErrorMessages[categoryErrorCodes.categoryInvalid],
        );
      }

      requireEditableCategory(category.systemKey);

      const siblings = await listSiblingsOrThrow(
        {
          ledgerId,
          parentId: category.parentId,
          type: category.type,
        },
        categoryErrorCodes.updateFailed,
      );
      const previous = siblings.find((sibling) => sibling.id === categoryId);
      if (!previous || previous.name.trim() !== name.trim()) {
        requireOrdinaryCategoryName(name);
      }
      if (hasDuplicateCategoryName(siblings, name, categoryId)) {
        throw new ConflictError(
          categoryErrorCodes.updateFailed,
          categoryErrorMessages[categoryErrorCodes.updateFailed],
        );
      }

      const updated = await withOperationError(
        categoryErrorCodes.updateFailed,
        () =>
          categoryRepository.updateDetails({
            categoryId,
            iconName,
            ledgerId,
            name: name.trim(),
            updatedBy: userId,
          }),
      );

      if (!updated) {
        throw conflictError(categoryErrorCodes.updateFailed);
      }
    },
  };
}
