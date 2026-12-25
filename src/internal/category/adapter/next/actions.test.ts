// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  categoryErrorCodes,
  categoryErrorMessages,
} from "internal/category/errors";
import {
  ConflictError,
  NotFoundError,
  RepositoryError,
} from "internal/shared/errors/appError";
import type { CategoryActionState } from "types/categories";

const mocks = vi.hoisted(() => ({
  archive: vi.fn(),
  archiveMany: vi.fn(),
  create: vi.fn(),
  createRequestContainer: vi.fn(),
  createServerRequestDependencies: vi.fn(),
  listRecordCounts: vi.fn(),
  merge: vi.fn(),
  moveToParent: vi.fn(),
  redirect: vi.fn(),
  reorder: vi.fn(),
  requireCurrentUserAndLedger: vi.fn(),
  revalidateCategoryMutation: vi.fn(),
  update: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("internal/category/adapter/next/revalidate", () => ({
  revalidateCategoryMutation: mocks.revalidateCategoryMutation,
}));
vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  requireCurrentUserAndLedger: mocks.requireCurrentUserAndLedger,
}));
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createServerRequestDependencies,
}));
vi.mock("internal/container", () => ({
  createRequestContainer: mocks.createRequestContainer,
}));

import {
  archiveCategories,
  archiveCategory,
  createCategory,
  loadCategoryRecordCounts,
  mergeCategories,
  moveCategory,
  reorderCategories,
  updateCategory,
} from "internal/category/adapter/next/actions";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const categoryId = "00000000-0000-4000-8000-000000000101";

function createCreateFormData(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  formData.set("iconName", "dining");
  formData.set("name", "餐饮");
  formData.set("parentId", "");
  formData.set("type", "expense");

  for (const [key, value] of Object.entries(overrides)) {
    formData.set(key, value);
  }

  return formData;
}

function createUpdateFormData() {
  const formData = new FormData();
  formData.set("categoryId", categoryId);
  formData.set("iconName", "noodles");
  formData.set("name", "外食");
  return formData;
}

function createArchiveFormData() {
  const formData = new FormData();
  formData.set("categoryId", categoryId);
  return formData;
}

function createReorderFormData() {
  const formData = new FormData();
  formData.set("categoryIds", JSON.stringify([categoryId]));
  formData.set("parentId", "");
  formData.set("type", "expense");
  return formData;
}

function expectErrorState(state: CategoryActionState, message: string) {
  expect(state).toEqual({
    error: message,
    errorKey: expect.any(String),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.redirect.mockImplementation((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  });
  mocks.requireCurrentUserAndLedger.mockResolvedValue({
    currentLedger: { id: ledgerId },
    userId,
  });
  mocks.createServerRequestDependencies.mockResolvedValue({});
  mocks.create.mockResolvedValue(categoryId);
  mocks.createRequestContainer.mockReturnValue({
    category: {
      service: {
        archive: mocks.archive,
        archiveMany: mocks.archiveMany,
        create: mocks.create,
        getCategoriesView: vi.fn(),
        listRecordCounts: mocks.listRecordCounts,
        merge: mocks.merge,
        moveToParent: mocks.moveToParent,
        reorder: mocks.reorder,
        update: mocks.update,
      },
    },
  });
});

describe("Category Server Actions", () => {
  it("创建成功后失效缓存并返回成功状态且不跳转", async () => {
    await expect(createCategory({}, createCreateFormData())).resolves.toEqual({
      success: "新增成功",
      createdCategory: {
        id: categoryId,
        name: "餐饮",
        type: "expense",
        parentId: null,
        iconName: "dining",
      },
    });

    expect(mocks.create).toHaveBeenCalledWith({
      iconName: "dining",
      ledgerId,
      name: "餐饮",
      parentId: null,
      type: "expense",
      userId,
    });
    expect(mocks.revalidateCategoryMutation).toHaveBeenCalledOnce();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("创建表单无效时返回安全错误状态", async () => {
    const state = await createCategory({}, createCreateFormData({ name: "" }));

    expectErrorState(
      state,
      categoryErrorMessages[categoryErrorCodes.nameRequired],
    );
    expect(mocks.createServerRequestDependencies).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("创建 Service 失败时保留应用异常 message", async () => {
    mocks.create.mockRejectedValue(
      new ConflictError(
        categoryErrorCodes.createFailed,
        categoryErrorMessages[categoryErrorCodes.createFailed],
      ),
    );

    const state = await createCategory({}, createCreateFormData());

    expectErrorState(
      state,
      categoryErrorMessages[categoryErrorCodes.createFailed],
    );
    expect(mocks.revalidateCategoryMutation).not.toHaveBeenCalled();
  });

  it.each([
    [
      "新增",
      createCategory,
      createCreateFormData,
      mocks.create,
      "create",
      categoryErrorMessages[categoryErrorCodes.createFailed],
    ],
    [
      "编辑",
      updateCategory,
      createUpdateFormData,
      mocks.update,
      "update",
      categoryErrorMessages[categoryErrorCodes.updateFailed],
    ],
    [
      "归档",
      archiveCategory,
      createArchiveFormData,
      mocks.archive,
      "archive",
      categoryErrorMessages[categoryErrorCodes.archiveFailed],
    ],
  ] as const)(
    "%s 未知异常时返回对应兜底提示且不跳转或失效缓存",
    async (_, action, form, service, operation, message) => {
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      try {
        service.mockRejectedValue(new Error("database unavailable"));
        const state = await action({}, form());
        expectErrorState(state, message);
        expect(state.success).toBeUndefined();
        expect(mocks.redirect).not.toHaveBeenCalled();
        expect(mocks.revalidateCategoryMutation).not.toHaveBeenCalled();
        expect(consoleError).toHaveBeenCalledWith(
          `[category] ${operation} failed unexpectedly`,
          { errorName: "Error" },
        );
      } finally {
        consoleError.mockRestore();
      }
    },
  );

  it("依赖初始化失败时返回安全提示且不调用 Service", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mocks.createServerRequestDependencies.mockRejectedValue(
      new Error("dependencies unavailable"),
    );

    const state = await createCategory({}, createCreateFormData());

    expectErrorState(
      state,
      categoryErrorMessages[categoryErrorCodes.createFailed],
    );
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.revalidateCategoryMutation).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledWith(
      "[category] create failed unexpectedly",
      { errorName: "Error" },
    );
    consoleError.mockRestore();
  });

  it("编辑和删除成功时返回成功状态并失效缓存且不跳转", async () => {
    await expect(updateCategory({}, createUpdateFormData())).resolves.toEqual({
      success: "保存成功",
    });
    await expect(archiveCategory({}, createArchiveFormData())).resolves.toEqual(
      { success: "删除成功" },
    );

    expect(mocks.update).toHaveBeenCalledWith({
      categoryId,
      iconName: "noodles",
      ledgerId,
      name: "外食",
      userId,
    });
    expect(mocks.archive).toHaveBeenCalledWith({
      categoryId,
      ledgerId,
      userId,
    });
    expect(mocks.revalidateCategoryMutation).toHaveBeenCalledTimes(2);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it.each([
    [
      new RepositoryError(categoryErrorCodes.reorderFailed, "排序失败"),
      "排序失败",
    ],
    [
      new ConflictError(
        categoryErrorCodes.reorderConflict,
        categoryErrorMessages[categoryErrorCodes.reorderConflict],
      ),
      categoryErrorMessages[categoryErrorCodes.reorderConflict],
    ],
    [
      new NotFoundError(
        categoryErrorCodes.ledgerInvalid,
        categoryErrorMessages[categoryErrorCodes.ledgerInvalid],
      ),
      categoryErrorMessages[categoryErrorCodes.ledgerInvalid],
    ],
  ])("排序失败时返回 Service message 且不失效缓存", async (error, message) => {
    mocks.reorder.mockRejectedValue(error);

    const state = await reorderCategories(createReorderFormData());

    expectErrorState(state, message);
    expect(mocks.revalidateCategoryMutation).not.toHaveBeenCalled();
  });

  it("排序成功后复用模块级缓存失效函数且不跳转", async () => {
    await expect(reorderCategories(createReorderFormData())).resolves.toEqual(
      {},
    );
    expect(mocks.revalidateCategoryMutation).toHaveBeenCalledOnce();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it.each([
    [
      "新增",
      createCategory,
      createCreateFormData,
      mocks.create,
      categoryErrorCodes.createFailed,
    ],
    [
      "编辑",
      updateCategory,
      createUpdateFormData,
      mocks.update,
      categoryErrorCodes.updateFailed,
    ],
    [
      "归档",
      archiveCategory,
      createArchiveFormData,
      mocks.archive,
      categoryErrorCodes.archiveFailed,
    ],
  ] as const)(
    "%s 失败时保留安全错误且不跳转或失效缓存",
    async (_, action, form, service, errorCode) => {
      service.mockRejectedValue(
        new ConflictError(errorCode, "分类操作无法完成。"),
      );
      const state = await action({}, form());
      expectErrorState(state, "分类操作无法完成。");
      expect(state.success).toBeUndefined();
      expect(mocks.redirect).not.toHaveBeenCalled();
      expect(mocks.revalidateCategoryMutation).not.toHaveBeenCalled();
    },
  );
  it("登录跳转保持原有 Next.js 控制流", async () => {
    mocks.requireCurrentUserAndLedger.mockRejectedValueOnce(
      new Error("NEXT_REDIRECT:/login"),
    );

    await expect(createCategory({}, createCreateFormData())).rejects.toThrow(
      "NEXT_REDIRECT:/login",
    );
    expect(mocks.createServerRequestDependencies).not.toHaveBeenCalled();
  });
});

describe("小分类移动与合并 Server Actions（#1257）", () => {
  const parentId = "00000000-0000-4000-8000-000000000102";
  const otherId = "00000000-0000-4000-8000-000000000103";

  function moveForm() {
    const formData = new FormData();
    formData.set("categoryId", categoryId);
    formData.set("categoryIds", JSON.stringify([otherId, categoryId]));
    formData.set("parentId", parentId);
    return formData;
  }

  function mergeForm(removeId = otherId) {
    const formData = new FormData();
    formData.set("keepCategoryId", categoryId);
    formData.set("removeCategoryId", removeId);
    return formData;
  }

  it("移动成功后失效缓存", async () => {
    await expect(moveCategory(moveForm())).resolves.toEqual({});
    expect(mocks.moveToParent).toHaveBeenCalledWith({
      categoryId,
      categoryIds: [otherId, categoryId],
      ledgerId,
      parentId,
      userId,
    });
    expect(mocks.revalidateCategoryMutation).toHaveBeenCalledOnce();
  });

  it("移动失败时返回 Service 的安全文案且不失效缓存", async () => {
    mocks.moveToParent.mockRejectedValue(
      new ConflictError(
        categoryErrorCodes.nameConflict,
        categoryErrorMessages[categoryErrorCodes.nameConflict],
      ),
    );
    expectErrorState(
      await moveCategory(moveForm()),
      categoryErrorMessages[categoryErrorCodes.nameConflict],
    );
    expect(mocks.revalidateCategoryMutation).not.toHaveBeenCalled();
  });

  it("合并成功后返回成功提示并失效缓存", async () => {
    await expect(mergeCategories({}, mergeForm())).resolves.toEqual({
      success: "合并成功",
    });
    expect(mocks.merge).toHaveBeenCalledWith({
      keepCategoryId: categoryId,
      ledgerId,
      removeCategoryId: otherId,
      userId,
    });
    expect(mocks.revalidateCategoryMutation).toHaveBeenCalledOnce();
  });

  it("合并的两边相同时不调用 Service", async () => {
    expectErrorState(
      await mergeCategories({}, mergeForm(categoryId)),
      categoryErrorMessages[categoryErrorCodes.mergeInvalid],
    );
    expect(mocks.merge).not.toHaveBeenCalled();
  });

  it("读取记录笔数，失败时返回安全文案", async () => {
    mocks.listRecordCounts.mockResolvedValueOnce({ [categoryId]: 2 });
    await expect(loadCategoryRecordCounts()).resolves.toEqual({
      recordCounts: { [categoryId]: 2 },
    });

    mocks.listRecordCounts.mockRejectedValueOnce(new Error("boom"));
    expectErrorState(
      await loadCategoryRecordCounts(),
      categoryErrorMessages[categoryErrorCodes.recordCountsLoadFailed],
    );
  });
});

describe("archiveCategories（#1327 多选删除）", () => {
  it("删除所选小分类，返回结果并让列表刷新", async () => {
    mocks.archiveMany.mockResolvedValue({ deletedCount: 1, skippedCount: 0 });

    await expect(archiveCategories([categoryId])).resolves.toEqual({
      successKey: expect.any(String),
      summary: { deletedCount: 1, skippedCount: 0 },
    });
    expect(mocks.archiveMany).toHaveBeenCalledWith({
      categoryIds: [categoryId],
      ledgerId,
      userId,
    });
    expect(mocks.revalidateCategoryMutation).toHaveBeenCalled();
  });

  it("id 不正确时不调用服务", async () => {
    await expect(archiveCategories(["x"])).resolves.toEqual({
      error: categoryErrorMessages[categoryErrorCodes.categoryInvalid],
      errorKey: expect.any(String),
    });
    expect(mocks.archiveMany).not.toHaveBeenCalled();
  });
});
