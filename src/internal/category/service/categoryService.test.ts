// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { categoryErrorCodes } from "internal/category/errors";
import type { CategoryRepository } from "internal/category/repository/categoryRepository";
import { createCategoryService } from "internal/category/service/categoryService";
import type { LedgerAccessService } from "internal/ledger";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
  RepositoryError,
} from "internal/shared/errors/appError";
import type { CategoryData as Category } from "internal/category/repository/categoryRepository";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const categoryId = "00000000-0000-4000-8000-000000000101";
const secondCategoryId = "00000000-0000-4000-8000-000000000102";
const parentId = "00000000-0000-4000-8000-000000000103";
const newCategoryId = "00000000-0000-4000-8000-000000000104";

function createRepository(
  overrides: Partial<CategoryRepository> = {},
): CategoryRepository {
  return {
    archive: vi.fn().mockResolvedValue(1),
    findActiveById: vi.fn().mockResolvedValue({
      id: categoryId,
      parentId: null,
      type: "expense",
    }),
    findActiveByIds: vi.fn().mockResolvedValue([]),
    findActiveByLedgerId: vi.fn().mockResolvedValue([]),
    findByIdsWithParents: vi.fn().mockResolvedValue([]),
    findActiveRootById: vi.fn().mockResolvedValue({
      id: parentId,
      parentId: null,
      type: "expense",
    }),
    insert: vi.fn().mockResolvedValue(newCategoryId),
    listActiveSiblings: vi.fn().mockResolvedValue([]),
    listRecordCounts: vi.fn().mockResolvedValue({}),
    merge: vi.fn().mockResolvedValue(true),
    moveToParent: vi.fn(),
    reorder: vi.fn(),
    updateDetails: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

function createLedgerAccessService(
  role: "owner" | "admin" | "member" | "viewer" | null = "owner",
): LedgerAccessService {
  return {
    getActiveMemberRole: vi.fn().mockResolvedValue(role),
  };
}

function createService(
  repository: CategoryRepository = createRepository(),
  role: "owner" | "admin" | "member" | "viewer" | null = "owner",
) {
  return createCategoryService({
    categoryRepository: repository,
    ledgerAccessService: createLedgerAccessService(role),
  });
}

const baseRow = {
  created_at: "2026-01-01T00:00:00.000Z",
  icon_name: null,
  sort_order: 10,
  type: "expense" as const,
};

describe("createCategoryService", () => {
  it("SSR 读取直接组装分类树并按真实成员角色返回管理权限", async () => {
    const rows: Category[] = [
      { ...baseRow, id: categoryId, name: "餐饮", parent_id: null },
      { ...baseRow, id: secondCategoryId, name: "外食", parent_id: categoryId },
    ];
    const repository = createRepository({
      findActiveByLedgerId: vi.fn().mockResolvedValue(rows),
    });
    const service = createService(repository, "member");

    await expect(
      service.getCategoriesView({
        ledgerId,
        userId,
      }),
    ).resolves.toEqual({
      canManageCategories: false,
      categories: [{ ...rows[0], children: [rows[1]] }],
      parentOptions: [
        { iconName: null, id: categoryId, name: "餐饮", type: "expense" },
      ],
    });
  });

  it("交易表单的分类候选带上分类图标", async () => {
    const repository = createRepository({
      findActiveByLedgerId: vi.fn().mockResolvedValue([
        {
          ...baseRow,
          icon_name: "noodles",
          id: categoryId,
          name: "餐饮",
          parent_id: null,
        },
      ]),
    });

    await expect(
      createService(repository, "member").listActiveSummaries({
        ledgerId,
        userId,
      }),
    ).resolves.toEqual([
      {
        icon_name: "noodles",
        id: categoryId,
        name: "餐饮",
        parent_id: null,
        type: baseRow.type,
      },
    ]);
  });

  it("非活动账本成员读取分类时返回 404", async () => {
    const repository = createRepository();
    const service = createService(repository, null);

    await expect(
      service.getCategoriesView({ ledgerId, userId }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(repository.findActiveByLedgerId).not.toHaveBeenCalled();
  });

  it("非 owner/admin 不能执行写操作且 Repository 不会被调用", async () => {
    const repository = createRepository();
    const service = createService(repository, "member");

    await expect(
      service.create({
        iconName: "dining",
        ledgerId,
        name: "餐饮",
        parentId: null,
        type: "expense",
        userId,
      }),
    ).rejects.toBeInstanceOf(AuthorizationError);
    expect(repository.listActiveSiblings).not.toHaveBeenCalled();
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it("创建小分类时验证父分类属于同一账本、同一类型且为大分类", async () => {
    const repository = createRepository({
      findActiveRootById: vi.fn().mockResolvedValue(null),
    });
    const service = createService(repository);

    await expect(
      service.create({
        iconName: "supermarket",
        ledgerId,
        name: "超市",
        parentId,
        type: "expense",
        userId,
      }),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.parentInvalid,
    });
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it("同级显示名称重复时返回冲突且不写入", async () => {
    const repository = createRepository({
      listActiveSiblings: vi.fn().mockResolvedValue([
        {
          iconName: "burger",
          id: secondCategoryId,
          name: "食费",
          sortOrder: 10,
        },
      ]),
    });
    const service = createService(repository);

    await expect(
      service.create({
        iconName: "dining",
        ledgerId,
        name: " 食费 ",
        parentId: null,
        type: "expense",
        userId,
      }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it("创建分类时保存名称与图标并按同级最大值加 10", async () => {
    const repository = createRepository({
      listActiveSiblings: vi.fn().mockResolvedValue([
        {
          iconName: "food",
          id: secondCategoryId,
          name: "主食",
          sortOrder: 20,
        },
      ]),
    });
    const service = createService(repository);

    await expect(
      service.create({
        iconName: "dining",
        ledgerId,
        name: "餐饮",
        parentId: null,
        type: "expense",
        userId,
      }),
    ).resolves.toBe(newCategoryId);

    expect(repository.insert).toHaveBeenCalledWith({
      createdBy: userId,
      iconName: "dining",
      ledgerId,
      name: "餐饮",
      parentId: null,
      sortOrder: 30,
      type: "expense",
    });
  });

  it("旧同名普通报销分类改图标时不按新增保留名称拦截", async () => {
    const repository = createRepository({
      listActiveSiblings: vi.fn().mockResolvedValue([
        {
          id: categoryId,
          name: "报销",
          iconName: "reimbursement",
          sortOrder: 0,
        },
      ]),
    });
    await createService(repository).update({
      categoryId,
      ledgerId,
      userId,
      name: "报销",
      iconName: "favorite",
    });
    expect(repository.updateDetails).toHaveBeenCalledWith(
      expect.objectContaining({ name: "报销", iconName: "favorite" }),
    );
  });

  it("更新分类时保持原父级和类型进行同级重名校验", async () => {
    const repository = createRepository({
      findActiveById: vi.fn().mockResolvedValue({
        id: categoryId,
        parentId,
        type: "expense",
      }),
    });
    const service = createService(repository);

    await service.update({
      categoryId,
      iconName: "noodles",
      ledgerId,
      name: "外食",
      userId,
    });

    expect(repository.listActiveSiblings).toHaveBeenCalledWith({
      ledgerId,
      parentId,
      type: "expense",
    });
    expect(repository.updateDetails).toHaveBeenCalledWith({
      categoryId,
      iconName: "noodles",
      ledgerId,
      name: "外食",
      updatedBy: userId,
    });
  });

  it("排序只调用一次事务型 Repository RPC", async () => {
    const reorder = vi.fn();
    const repository = createRepository({ reorder });
    const service = createService(repository);

    await service.reorder({
      categoryIds: [secondCategoryId, categoryId],
      ledgerId,
      parentId: null,
      type: "expense",
      userId,
    });

    expect(reorder).toHaveBeenCalledOnce();
    expect(reorder).toHaveBeenCalledWith({
      categoryIds: [secondCategoryId, categoryId],
      ledgerId,
      parentId: null,
      type: "expense",
    });
    expect(repository.listActiveSiblings).not.toHaveBeenCalled();
  });

  it("无分类管理权限时不会调用排序 RPC", async () => {
    const repository = createRepository();
    const service = createService(repository, "member");

    await expect(
      service.reorder({
        categoryIds: [categoryId],
        ledgerId,
        parentId: null,
        type: "expense",
        userId,
      }),
    ).rejects.toBeInstanceOf(AuthorizationError);
    expect(repository.reorder).not.toHaveBeenCalled();
  });

  it("排序 RPC 失败时转换为既有 reorder_failed 语义", async () => {
    const repository = createRepository({
      reorder: vi
        .fn()
        .mockRejectedValue(
          new RepositoryError("category_reorder_failed", "失败"),
        ),
    });
    const service = createService(repository);

    await expect(
      service.reorder({
        categoryIds: [categoryId],
        ledgerId,
        parentId: null,
        type: "expense",
        userId,
      }),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.reorderFailed,
      details: undefined,
    });
  });

  it("归档大分类时同时归档其直接子分类", async () => {
    const repository = createRepository();
    const service = createService(repository);

    await service.archive({ categoryId, ledgerId, userId });

    expect(repository.archive).toHaveBeenCalledWith({
      archivedAt: expect.any(String),
      archivedBy: userId,
      categoryIds: [categoryId],
      includeChildren: true,
      ledgerId,
    });
  });

  it("多选删除（#1327）只归档普通小分类，系统分类、大分类、已删除的跳过", async () => {
    const systemChildId = "00000000-0000-4000-8000-000000000105";
    const missingId = "00000000-0000-4000-8000-000000000106";
    const repository = createRepository({
      archive: vi.fn().mockResolvedValue(1),
      findActiveByIds: vi.fn().mockResolvedValue([
        { id: categoryId, parentId, type: "expense" },
        {
          id: systemChildId,
          parentId,
          systemKey: "transfer_fee",
          type: "expense",
        },
        { id: secondCategoryId, parentId: null, type: "expense" },
      ]),
    });
    const service = createService(repository);
    const categoryIds = [
      categoryId,
      systemChildId,
      secondCategoryId,
      missingId,
    ];

    await expect(
      service.archiveMany({ categoryIds, ledgerId, userId }),
    ).resolves.toEqual({ deletedCount: 1, skippedCount: 3 });
    expect(repository.archive).toHaveBeenCalledWith({
      archivedAt: expect.any(String),
      archivedBy: userId,
      categoryIds: [categoryId],
      includeChildren: false,
      ledgerId,
    });
  });

  it("多选删除没有可删的分类时不写入", async () => {
    const repository = createRepository();
    const service = createService(repository);

    await expect(
      service.archiveMany({ categoryIds: [categoryId], ledgerId, userId }),
    ).resolves.toEqual({ deletedCount: 0, skippedCount: 1 });
    expect(repository.archive).not.toHaveBeenCalled();
  });

  it("分类归档或更新在前置检查后未命中时返回 409", async () => {
    const archiveRepository = createRepository({
      archive: vi.fn().mockResolvedValue(0),
    });
    const updateRepository = createRepository({
      updateDetails: vi.fn().mockResolvedValue(false),
    });

    await expect(
      createService(archiveRepository).archive({
        categoryId,
        ledgerId,
        userId,
      }),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(
      createService(updateRepository).update({
        categoryId,
        iconName: "noodles",
        ledgerId,
        name: "外食",
        userId,
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("Issue #944：系统分类 Service 防线", () => {
  const rootId = "94400000-0000-4000-8000-000000000001";
  const refundId = "94400000-0000-4000-8000-000000000002";

  it("普通分类候选排除系统分类，但筛选候选和管理页仍包含", async () => {
    const rows: Category[] = [
      {
        ...baseRow,
        id: categoryId,
        name: "工资",
        parent_id: null,
        type: "income",
      },
      {
        ...baseRow,
        id: rootId,
        name: "特殊收入",
        parent_id: null,
        system_key: "special_income",
        type: "income",
      },
      {
        ...baseRow,
        id: refundId,
        name: "退款",
        parent_id: rootId,
        system_key: "refund",
        type: "income",
      },
    ];
    const service = createService(
      createRepository({
        findActiveByLedgerId: vi.fn().mockResolvedValue(rows),
      }),
    );

    const ordinary = await service.listActiveSummaries({ ledgerId, userId });
    expect(ordinary.map((category) => category.id)).toEqual([categoryId]);

    const filter = await service.listActiveSummaries({
      includeSystem: true,
      ledgerId,
      userId,
    });
    expect(filter.map((category) => category.id)).toEqual([
      categoryId,
      rootId,
      refundId,
    ]);

    const management = await service.getCategoriesView({
      ledgerId,
      userId,
    });
    expect(management.categories[1].children[0].system_key).toBe("refund");
    expect(management.parentOptions).toEqual([
      { iconName: null, id: categoryId, name: "工资", type: "income" },
    ]);
  });

  it.each([
    "特殊收入",
    "退款",
    "报销",
    "返金",
    "精算",
    "Special income",
    "Refund",
  ])("不允许创建或改名为系统保留名称：%s", async (name) => {
    const repository = createRepository();
    const service = createService(repository);
    await expect(
      service.create({
        iconName: "dining",
        ledgerId,
        name,
        parentId: null,
        type: "income",
        userId,
      }),
    ).rejects.toMatchObject({ code: categoryErrorCodes.nameReserved });
    await expect(
      service.update({
        categoryId,
        iconName: "dining",
        ledgerId,
        name,
        userId,
      }),
    ).rejects.toMatchObject({ code: categoryErrorCodes.nameReserved });
    expect(repository.insert).not.toHaveBeenCalled();
    expect(repository.updateDetails).not.toHaveBeenCalled();
  });

  it("不允许在系统大分类下新增子分类", async () => {
    const repository = createRepository({
      findActiveRootById: vi.fn().mockResolvedValue({
        id: rootId,
        parentId: null,
        systemKey: "special_income",
        type: "income",
      }),
    });
    await expect(
      createService(repository).create({
        iconName: "dining",
        ledgerId,
        name: "临时分类",
        parentId: rootId,
        type: "income",
        userId,
      }),
    ).rejects.toMatchObject({ code: categoryErrorCodes.systemParentLocked });
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it("系统分类不能更新或归档", async () => {
    const repository = createRepository({
      findActiveById: vi.fn().mockResolvedValue({
        id: refundId,
        parentId: rootId,
        systemKey: "refund",
        type: "income",
      }),
    });
    const service = createService(repository);
    await expect(
      service.update({
        categoryId: refundId,
        iconName: "dining",
        ledgerId,
        name: "退款修改",
        userId,
      }),
    ).rejects.toMatchObject({ code: categoryErrorCodes.systemLocked });
    await expect(
      service.archive({
        categoryId: refundId,
        ledgerId,
        userId,
      }),
    ).rejects.toMatchObject({ code: categoryErrorCodes.systemLocked });
    expect(repository.updateDetails).not.toHaveBeenCalled();
    expect(repository.archive).not.toHaveBeenCalled();
  });
});

describe("小分类移动与合并（#1257）", () => {
  it("移动只调用事务型 Repository RPC", async () => {
    const moveToParent = vi.fn();
    const service = createService(createRepository({ moveToParent }));

    await service.moveToParent({
      categoryId,
      categoryIds: [secondCategoryId, categoryId],
      ledgerId,
      parentId,
      userId,
    });

    expect(moveToParent).toHaveBeenCalledWith({
      categoryId,
      categoryIds: [secondCategoryId, categoryId],
      ledgerId,
      parentId,
    });
  });

  it("合并时有一边已不存在则提示刷新", async () => {
    const service = createService(
      createRepository({ merge: vi.fn().mockResolvedValue(false) }),
    );

    await expect(
      service.merge({
        keepCategoryId: categoryId,
        ledgerId,
        removeCategoryId: secondCategoryId,
        userId,
      }),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.mergeConflict,
      name: ConflictError.name,
    });
  });

  it.each(["moveToParent", "merge", "listRecordCounts"] as const)(
    "没有分类管理权限时不调用 %s",
    async (method) => {
      const repository = createRepository();
      const service = createService(repository, "member");
      const input = {
        categoryId,
        categoryIds: [categoryId],
        keepCategoryId: categoryId,
        ledgerId,
        parentId,
        removeCategoryId: secondCategoryId,
        userId,
      };

      await expect(service[method](input)).rejects.toMatchObject({
        code: categoryErrorCodes.permissionDenied,
      });
      expect(repository[method]).not.toHaveBeenCalled();
    },
  );

  it("读取各小分类的记录笔数", async () => {
    const service = createService(
      createRepository({
        listRecordCounts: vi.fn().mockResolvedValue({ [categoryId]: 3 }),
      }),
    );

    await expect(
      service.listRecordCounts({ ledgerId, userId }),
    ).resolves.toEqual({ [categoryId]: 3 });
  });
});
