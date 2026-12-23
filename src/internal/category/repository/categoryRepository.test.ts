// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  categoryErrorCodes,
  categoryErrorMessages,
} from "internal/category/errors";
import { createSupabaseCategoryRepository } from "internal/category/repository/categoryRepository";
import {
  AuthorizationError,
  ConflictError,
  RepositoryError,
  ValidationError,
  NotFoundError,
} from "internal/shared/errors/appError";
import { type Logger } from "internal/shared/logging/logger";
import { createSupabaseMock } from "test/supabaseMock";
describe("createSupabaseCategoryRepository", () => {
  const ledgerId = "00000000-0000-4000-8000-000000000032";
  const userId = "00000000-0000-4000-8000-000000000031";
  const categoryId = "00000000-0000-4000-8000-000000000101";
  const secondCategoryId = "00000000-0000-4000-8000-000000000102";
  const parentId = "00000000-0000-4000-8000-000000000103";
  function createLogger(): Logger {
    return { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
  }
  it("SSR 读取只查询指定账本的未归档分类并保持排序", async () => {
    const supabase = createSupabaseMock({ queryResponses: [{ data: [] }] });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(repository.findActiveByLedgerId(ledgerId)).resolves.toEqual(
      [],
    );
    expect(supabase.queries[0].calls).toEqual(
      expect.arrayContaining([
        { args: ["ledger_id", ledgerId], method: "eq" },
        { args: ["is_archived", false], method: "eq" },
        { args: ["type", { ascending: true }], method: "order" },
        { args: ["sort_order", { ascending: true }], method: "order" },
        { args: ["name", { ascending: true }], method: "order" },
      ]),
    );
  });
  it("父分类查询同时限制账本、类型、未归档和根节点", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: { id: parentId, parent_id: null, type: "expense" },
        },
      ],
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.findActiveRootById({
        categoryId: parentId,
        ledgerId,
        type: "expense",
      }),
    ).resolves.toEqual({
      id: parentId,
      parentId: null,
      type: "expense",
    });
    expect(supabase.queries[0].calls).toEqual(
      expect.arrayContaining([
        { args: ["id", parentId], method: "eq" },
        { args: ["ledger_id", ledgerId], method: "eq" },
        { args: ["type", "expense"], method: "eq" },
        { args: ["is_archived", false], method: "eq" },
        { args: ["parent_id", null], method: "is" },
      ]),
    );
  });
  it("同级查询按 parentId 限制范围并转换字段", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            {
              icon_name: "dining",
              id: categoryId,
              name: "餐饮",
              sort_order: 10,
            },
          ],
        },
      ],
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.listActiveSiblings({
        ledgerId,
        parentId,
        type: "expense",
      }),
    ).resolves.toEqual([
      {
        iconName: "dining",
        id: categoryId,
        name: "餐饮",
        sortOrder: 10,
      },
    ]);
    expect(supabase.queries[0].calls).toContainEqual({
      args: ["parent_id", parentId],
      method: "eq",
    });
  });
  it("创建分类时写入名称、图标、排序和审计字段，并返回新分类 id", async () => {
    const categoryId = "00000000-0000-4000-8000-000000003001";
    const supabase = createSupabaseMock({
      queryResponses: [{ data: { id: categoryId } }],
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.insert({
        createdBy: userId,
        iconName: "dining",
        ledgerId,
        name: "餐饮",
        parentId: null,
        sortOrder: 20,
        type: "expense",
      }),
    ).resolves.toBe(categoryId);
    expect(supabase.queries[0].calls).toContainEqual({
      args: [
        {
          created_by: userId,
          icon_name: "dining",
          ledger_id: ledgerId,
          name: "餐饮",
          parent_id: null,
          sort_order: 20,
          type: "expense",
          updated_by: userId,
        },
      ],
      method: "insert",
    });
  });
  it("归档大分类时使用自身或直接子分类条件", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [{ count: 2 }],
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.archive({
        archivedAt: "2026-07-21T00:00:00.000Z",
        archivedBy: userId,
        categoryIds: [categoryId],
        includeChildren: true,
        ledgerId,
      }),
    ).resolves.toBe(2);
    expect(supabase.queries[0].calls).toContainEqual({
      args: [`id.in.(${categoryId}),parent_id.in.(${categoryId})`],
      method: "or",
    });
  });
  it("多选删除（#1327）用一条 update 归档所选小分类", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [{ count: 2 }],
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.archive({
        archivedAt: "2026-07-21T00:00:00.000Z",
        archivedBy: userId,
        categoryIds: [categoryId, secondCategoryId],
        includeChildren: false,
        ledgerId,
      }),
    ).resolves.toBe(2);
    expect(supabase.from).toHaveBeenCalledOnce();
    expect(supabase.queries[0].calls).toContainEqual({
      args: ["id", [categoryId, secondCategoryId]],
      method: "in",
    });
  });
  it("一次排序只调用一个事务型 RPC 且不逐条更新", async () => {
    const supabase = createSupabaseMock({ rpcResponse: { data: 2 } });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await repository.reorder({
      categoryIds: [secondCategoryId, categoryId],
      ledgerId,
      parentId: null,
      type: "expense",
    });
    expect(supabase.rpc).toHaveBeenCalledOnce();
    expect(supabase.rpc).toHaveBeenCalledWith("reorder_categories", {
      p_category_ids: [secondCategoryId, categoryId],
      p_ledger_id: ledgerId,
      p_parent_id: null,
      p_type: "expense",
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });
  it("排序 RPC 的权限错误转换为 AuthorizationError", async () => {
    const supabase = createSupabaseMock({
      rpcResponse: {
        error: {
          code: "42501",
          details: "permission_denied",
          message: "permission_denied",
        },
      },
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.reorder({
        categoryIds: [categoryId],
        ledgerId,
        parentId: null,
        type: "expense",
      }),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.permissionDenied,
      name: AuthorizationError.name,
    });
  });
  it("排序 RPC 的集合过期错误转换为可刷新冲突", async () => {
    const logger = createLogger();
    const supabase = createSupabaseMock({
      rpcResponse: {
        error: {
          code: "22023",
          details: "category_set_invalid",
          message: "category_set_invalid",
        },
      },
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      logger,
    );
    await expect(
      repository.reorder({
        categoryIds: [categoryId, categoryId],
        ledgerId,
        parentId,
        type: "expense",
      }),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.reorderConflict,
      name: ConflictError.name,
    });
    expect(logger.error).toHaveBeenCalledWith(
      "[category] failed to reorder categories transactionally",
      {
        categoryCount: 2,
        databaseCode: "22023",
        databaseDetails: "category_set_invalid",
        databaseMessage: "category_set_invalid",
        ledgerId,
        parentId,
        type: "expense",
      },
    );
  });
  it("排序 RPC 的参数错误保留具体校验语义", async () => {
    const supabase = createSupabaseMock({
      rpcResponse: {
        error: {
          code: "22023",
          details: "category_parent_invalid",
          message: "category_parent_invalid",
        },
      },
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.reorder({
        categoryIds: [categoryId],
        ledgerId,
        parentId,
        type: "expense",
      }),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.parentInvalid,
      name: ValidationError.name,
    });
  });
  it("排序 RPC 返回的写入数异常时按失败处理", async () => {
    const logger = createLogger();
    const supabase = createSupabaseMock({ rpcResponse: { data: 1 } });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      logger,
    );
    await expect(
      repository.reorder({
        categoryIds: [categoryId, secondCategoryId],
        ledgerId,
        parentId: null,
        type: "expense",
      }),
    ).rejects.toBeInstanceOf(RepositoryError);
    expect(logger.error).toHaveBeenCalledWith(
      "[category] category reorder RPC returned an unexpected count",
      {
        actualCount: 1,
        code: undefined,
        expectedCount: 2,
        ledgerId,
        message: "unexpected updated category count",
        parentId: null,
        type: "expense",
      },
    );
  });
  it("Supabase 错误会记录安全字段并转换为 RepositoryError", async () => {
    const logger = createLogger();
    const supabase = createSupabaseMock({
      queryResponses: [{ error: { code: "42501", message: "RLS denied" } }],
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      logger,
    );
    await expect(
      repository.findActiveById({ categoryId, ledgerId }),
    ).rejects.toBeInstanceOf(RepositoryError);
    expect(logger.error).toHaveBeenCalledWith(
      "[category] failed to load category",
      {
        categoryId,
        code: "42501",
        ledgerId,
        message: "RLS denied",
      },
    );
  });
});
describe("\u5206\u7C7B\u6392\u5E8F\u8D26\u672C\u5931\u6548\u9519\u8BEF", () => {
  const ledgerId = "00000000-0000-4000-8000-000000000032";
  const categoryId = "00000000-0000-4000-8000-000000000101";
  function createLogger(): Logger {
    return { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
  }
  it("ledger_not_found 不复用分类集合过期错误", async () => {
    const supabase = createSupabaseMock({
      rpcResponse: {
        error: {
          code: "P0002",
          details: "  ledger_not_found\n",
          message: "ledger_not_found",
        },
      },
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.reorder({
        categoryIds: [categoryId],
        ledgerId,
        parentId: null,
        type: "expense",
      }),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.ledgerInvalid,
      message: categoryErrorMessages[categoryErrorCodes.ledgerInvalid],
      name: NotFoundError.name,
    });
  });
  it("ledger_required 不落入通用排序失败错误", async () => {
    const supabase = createSupabaseMock({
      rpcResponse: {
        error: {
          code: "22023",
          details: "ledger_required",
          message: "ledger_required",
        },
      },
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.reorder({
        categoryIds: [categoryId],
        ledgerId,
        parentId: null,
        type: "expense",
      }),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.ledgerInvalid,
      message: categoryErrorMessages[categoryErrorCodes.ledgerInvalid],
      name: NotFoundError.name,
    });
  });
});

describe("Issue #944：系统分类数据库错误映射", () => {
  const ledgerId = "00000000-0000-4000-8000-000000000032";
  const categoryId = "94400000-0000-4000-8000-000000000002";
  const userId = "00000000-0000-4000-8000-000000000031";

  it.each([
    ["category_system_locked", categoryErrorCodes.systemLocked],
    ["category_name_reserved", categoryErrorCodes.nameReserved],
    ["category_system_parent_locked", categoryErrorCodes.systemParentLocked],
  ])("将 %s 转成稳定 ValidationError", async (detail, expectedCode) => {
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          error: { code: "22023", details: detail, message: detail },
        },
      ],
    });
    const repository = createSupabaseCategoryRepository(
      supabase.client as never,
      { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
    );
    await expect(
      repository.updateDetails({
        categoryId,
        iconName: "dining",
        ledgerId,
        name: "新分类",
        updatedBy: userId,
      }),
    ).rejects.toMatchObject({ code: expectedCode });
  });
});

describe("小分类移动与合并 RPC（#1257）", () => {
  const ledgerId = "00000000-0000-4000-8000-000000000032";
  const childId = "00000000-0000-4000-8000-000000000111";
  const parentId = "00000000-0000-4000-8000-000000000112";
  const otherId = "00000000-0000-4000-8000-000000000113";
  function createRepository(rpcResponse: Record<string, unknown>) {
    const logger: Logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
    const supabase = createSupabaseMock({ rpcResponse });
    return {
      logger,
      repository: createSupabaseCategoryRepository(
        supabase.client as never,
        logger,
      ),
      supabase,
    };
  }
  function rpcError(details: string) {
    return { error: { code: "22023", details, message: details } };
  }

  it("移动调用事务型 RPC 并带上目标大分类的完整顺序", async () => {
    const { repository, supabase } = createRepository({ data: 2 });
    await repository.moveToParent({
      categoryId: childId,
      categoryIds: [otherId, childId],
      ledgerId,
      parentId,
    });
    expect(supabase.rpc).toHaveBeenCalledWith("move_category_to_parent", {
      p_category_id: childId,
      p_category_ids: [otherId, childId],
      p_ledger_id: ledgerId,
      p_parent_id: parentId,
    });
  });

  it.each([
    ["category_name_conflict", categoryErrorCodes.nameConflict, ConflictError],
    ["category_set_invalid", categoryErrorCodes.reorderConflict, ConflictError],
    [
      "category_parent_invalid",
      categoryErrorCodes.parentInvalid,
      ValidationError,
    ],
    [
      "category_system_parent_locked",
      categoryErrorCodes.systemParentLocked,
      ValidationError,
    ],
    [
      "category_system_locked",
      categoryErrorCodes.systemLocked,
      ValidationError,
    ],
  ] as const)(
    "移动 RPC 的 %s 转成稳定错误",
    async (detail, code, errorClass) => {
      const { repository } = createRepository(rpcError(detail));
      await expect(
        repository.moveToParent({
          categoryId: childId,
          categoryIds: [childId],
          ledgerId,
          parentId,
        }),
      ).rejects.toMatchObject({ code, name: errorClass.name });
    },
  );

  it("移动 RPC 的未知错误记录日志后转成移动失败", async () => {
    const { logger, repository } = createRepository({
      error: { code: "XX000", details: null, message: "boom" },
    });
    await expect(
      repository.moveToParent({
        categoryId: childId,
        categoryIds: [childId],
        ledgerId,
        parentId,
      }),
    ).rejects.toMatchObject({
      message: categoryErrorMessages[categoryErrorCodes.moveFailed],
      name: RepositoryError.name,
    });
    expect(logger.error).toHaveBeenCalledWith(
      "[category] failed to move category to another parent",
      expect.objectContaining({ categoryId: childId, databaseMessage: "boom" }),
    );
  });

  it("合并调用 RPC 并返回是否合并成功", async () => {
    const { repository, supabase } = createRepository({ data: true });
    await expect(
      repository.merge({
        keepCategoryId: childId,
        ledgerId,
        removeCategoryId: otherId,
      }),
    ).resolves.toBe(true);
    expect(supabase.rpc).toHaveBeenCalledWith("merge_categories", {
      p_keep_category_id: childId,
      p_ledger_id: ledgerId,
      p_remove_category_id: otherId,
    });

    const stale = createRepository({ data: false });
    await expect(
      stale.repository.merge({
        keepCategoryId: childId,
        ledgerId,
        removeCategoryId: otherId,
      }),
    ).resolves.toBe(false);
  });

  it("合并 RPC 的类型不一致转成校验错误", async () => {
    const { repository } = createRepository(rpcError("category_merge_invalid"));
    await expect(
      repository.merge({
        keepCategoryId: childId,
        ledgerId,
        removeCategoryId: otherId,
      }),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.mergeInvalid,
      name: ValidationError.name,
    });
  });

  it("记录笔数转成以小分类 id 为键的对象，失败时转成读取失败", async () => {
    const { repository } = createRepository({
      data: [{ category_id: childId, record_count: 3 }],
    });
    await expect(repository.listRecordCounts(ledgerId)).resolves.toEqual({
      [childId]: 3,
    });

    const failed = createRepository({
      error: { code: "XX000", details: null, message: "boom" },
    });
    await expect(
      failed.repository.listRecordCounts(ledgerId),
    ).rejects.toMatchObject({
      code: categoryErrorCodes.recordCountsLoadFailed,
      name: RepositoryError.name,
    });
  });
});
