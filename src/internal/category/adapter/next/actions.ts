"use server";

import { translate } from "i18n/translate";
import { revalidateCategoryMutation } from "internal/category/adapter/next/revalidate";
import {
  categoryErrorCodes,
  categoryErrorMessages,
  type CategoryErrorCode,
  type CategoryValidationErrorCode,
} from "internal/category/errors";
import {
  parseArchiveCategoryForm,
  parseCreateCategoryForm,
  parseMergeCategoriesForm,
  parseMoveCategoryForm,
  parseReorderCategoriesForm,
  parseUpdateCategoryForm,
} from "internal/category/schema";
import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createErrorState } from "internal/shared/adapter/next/actionState";
import { parseBatchIds } from "internal/shared/schema/batchIds";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { AppError } from "internal/shared/errors/appError";
import type {
  CategoryActionState,
  CategoryRecordCountsLoadAction,
} from "types/categories";
import type {
  BatchArchiveActionState,
  BatchArchiveSummary,
} from "types/listSelection";

function validationErrorState(
  code: CategoryValidationErrorCode,
): CategoryActionState {
  return createErrorState(categoryErrorMessages[code]);
}

function actionErrorState(
  error: unknown,
  fallbackCode: CategoryErrorCode,
  operation: string,
): CategoryActionState {
  if (error instanceof AppError) {
    return createErrorState(error.message);
  }

  console.error(`[category] ${operation} failed unexpectedly`, {
    errorName: error instanceof Error ? error.name : "unknown",
  });
  return createErrorState(categoryErrorMessages[fallbackCode]);
}

async function getCategoryService() {
  const dependencies = await createServerRequestDependencies();
  return createRequestContainer(dependencies).category.service;
}

export async function createCategory(
  _previousState: CategoryActionState,
  formData: FormData,
): Promise<CategoryActionState> {
  const validation = parseCreateCategoryForm(formData);

  if (!validation.ok) {
    return validationErrorState(validation.error);
  }

  const { currentLedger, userId } = await requireCurrentUserAndLedger();

  let id: string;
  try {
    const service = await getCategoryService();
    id = await service.create({
      ...validation.value,
      ledgerId: currentLedger.id,
      userId,
    });
  } catch (error) {
    return actionErrorState(error, categoryErrorCodes.createFailed, "create");
  }

  revalidateCategoryMutation();
  return {
    success: translate("category.success.create"),
    createdCategory: {
      id,
      ...validation.value,
    },
  };
}

export async function updateCategory(
  _previousState: CategoryActionState,
  formData: FormData,
): Promise<CategoryActionState> {
  const validation = parseUpdateCategoryForm(formData);

  if (!validation.ok) {
    return validationErrorState(validation.error);
  }

  const { currentLedger, userId } = await requireCurrentUserAndLedger();

  try {
    const service = await getCategoryService();
    await service.update({
      ...validation.value,
      ledgerId: currentLedger.id,
      userId,
    });
  } catch (error) {
    return actionErrorState(error, categoryErrorCodes.updateFailed, "update");
  }

  revalidateCategoryMutation();
  return { success: translate("category.success.update") };
}

export async function archiveCategory(
  _previousState: CategoryActionState,
  formData: FormData,
): Promise<CategoryActionState> {
  const validation = parseArchiveCategoryForm(formData);

  if (!validation.ok) {
    return validationErrorState(validation.error);
  }

  const { currentLedger, userId } = await requireCurrentUserAndLedger();

  try {
    const service = await getCategoryService();
    await service.archive({
      categoryId: validation.value.categoryId,
      ledgerId: currentLedger.id,
      userId,
    });
  } catch (error) {
    return actionErrorState(error, categoryErrorCodes.archiveFailed, "archive");
  }

  revalidateCategoryMutation();
  return { success: translate("category.success.archive") };
}

/** 分类管理多选删除小分类（#1327）：留在原页面，列表随缓存失效刷新。 */
export async function archiveCategories(
  categoryIds: string[],
): Promise<BatchArchiveActionState> {
  const validation = parseBatchIds(
    categoryIds,
    categoryErrorCodes.categoryInvalid,
  );
  if (!validation.ok) return validationErrorState(validation.error);

  const { currentLedger, userId } = await requireCurrentUserAndLedger();

  let summary: BatchArchiveSummary;
  try {
    summary = await (
      await getCategoryService()
    ).archiveMany({
      categoryIds: validation.value,
      ledgerId: currentLedger.id,
      userId,
    });
  } catch (error) {
    return actionErrorState(
      error,
      categoryErrorCodes.archiveFailed,
      "archive categories",
    );
  }

  if (summary.deletedCount > 0) revalidateCategoryMutation();
  return { summary, successKey: crypto.randomUUID() };
}

export async function reorderCategories(
  formData: FormData,
): Promise<CategoryActionState> {
  const validation = parseReorderCategoriesForm(formData);

  if (!validation.ok) {
    return validationErrorState(validation.error);
  }

  const { currentLedger, userId } = await requireCurrentUserAndLedger();

  try {
    const service = await getCategoryService();
    await service.reorder({
      ...validation.value,
      ledgerId: currentLedger.id,
      userId,
    });
  } catch (error) {
    return actionErrorState(error, categoryErrorCodes.reorderFailed, "reorder");
  }

  revalidateCategoryMutation();
  return {};
}

/** 拖到其他大分类：移动小分类并保存目标大分类下的顺序（#1257）。 */
export async function moveCategory(
  formData: FormData,
): Promise<CategoryActionState> {
  const validation = parseMoveCategoryForm(formData);

  if (!validation.ok) {
    return validationErrorState(validation.error);
  }

  const { currentLedger, userId } = await requireCurrentUserAndLedger();

  try {
    const service = await getCategoryService();
    await service.moveToParent({
      ...validation.value,
      ledgerId: currentLedger.id,
      userId,
    });
  } catch (error) {
    return actionErrorState(error, categoryErrorCodes.moveFailed, "move");
  }

  revalidateCategoryMutation();
  return {};
}

/** 合并两个小分类：被合并方的记录改到保留方，被合并方归档（#1257）。 */
export async function mergeCategories(
  _previousState: CategoryActionState,
  formData: FormData,
): Promise<CategoryActionState> {
  const validation = parseMergeCategoriesForm(formData);

  if (!validation.ok) {
    return validationErrorState(validation.error);
  }

  const { currentLedger, userId } = await requireCurrentUserAndLedger();

  try {
    const service = await getCategoryService();
    await service.merge({
      ...validation.value,
      ledgerId: currentLedger.id,
      userId,
    });
  } catch (error) {
    return actionErrorState(error, categoryErrorCodes.mergeFailed, "merge");
  }

  revalidateCategoryMutation();
  return { success: translate("category.success.merge") };
}

/** 打开「与哪个小分类合并」抽屉时才读取各小分类的记录笔数。 */
export const loadCategoryRecordCounts: CategoryRecordCountsLoadAction =
  async function loadCategoryRecordCounts() {
    const { currentLedger, userId } = await requireCurrentUserAndLedger();

    try {
      const service = await getCategoryService();
      const recordCounts = await service.listRecordCounts({
        ledgerId: currentLedger.id,
        userId,
      });
      return { recordCounts };
    } catch (error) {
      return actionErrorState(
        error,
        categoryErrorCodes.recordCountsLoadFailed,
        "load record counts",
      );
    }
  };
