// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import {
  getMerchantErrorMessage,
  merchantErrorCodes,
  merchantErrorMessages,
} from "internal/merchant/errors";
import { createSupabaseMerchantRepository } from "internal/merchant/repository/merchantRepository";
import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  NotFoundError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import { createSupabaseMock } from "test/supabaseMock";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const merchantId = "00000000-0000-4000-8000-000000001001";

function createLogger() {
  return { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
}

describe("createSupabaseMerchantRepository", () => {
  it("导出标签按账本过滤并读取后续页，保留历史关联", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [{ merchant_id: merchantId, merchant_tags: { name: "餐饮" } }],
        },
        {
          data: [{ merchant_id: merchantId, merchant_tags: { name: "附近" } }],
        },
        { data: [] },
      ],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.listExportTagNames(ledgerId, [merchantId]),
    ).resolves.toEqual([
      { merchantId, name: "餐饮" },
      { merchantId, name: "附近" },
    ]);
    expect(supabase.queries[0].calls).toContainEqual({
      method: "eq",
      args: ["merchant_tags.ledger_id", ledgerId],
    });
    expect(supabase.queries[1].calls).toContainEqual({
      method: "range",
      args: [1, 500],
    });
  });

  it("导出标签查询失败转成安全的持久层错误", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [{ error: { message: "private SQL", code: "XX000" } }],
    });
    const logger = createLogger();
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      logger,
    );
    const operation = repository.listExportTagNames(ledgerId, [merchantId]);
    await expect(operation).rejects.toBeInstanceOf(RepositoryError);
    await expect(operation).rejects.toMatchObject({
      message: getMerchantErrorMessage(
        merchantErrorCodes.merchantTagListFailed,
      ),
    });
    expect(logger.error).toHaveBeenCalled();
  });

  it("交易选项优先使用首选别名作为展示名称", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ icon_url: null, id: merchantId, name: "正式商家名" }] },
        { data: [{ alias: "展示名", merchant_id: merchantId }] },
      ],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.findSummariesByIds(ledgerId, [merchantId]),
    ).resolves.toEqual([{ icon_url: null, id: merchantId, name: "展示名" }]);
  });

  it("商家列表只读取指定账本的未归档记录并按既有顺序排序", async () => {
    const supabase = createSupabaseMock({ queryResponses: [{ data: [] }] });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(repository.listActive(ledgerId)).resolves.toEqual({
      merchants: [],
      tags: [],
    });

    expect(supabase.queries).toHaveLength(2);
    expect(supabase.queries[0].table).toBe("merchant");
    expect(supabase.queries[0].calls).toEqual(
      expect.arrayContaining([
        { args: ["ledger_id", ledgerId], method: "eq" },
        { args: ["is_archived", false], method: "eq" },
        { args: ["sort_order", { ascending: true }], method: "order" },
        { args: ["created_at", { ascending: false }], method: "order" },
      ]),
    );
  });

  it("商家列表会按标签排序装配别名、标签及统一计算的商家数量", async () => {
    const aliasId = "00000000-0000-4000-8000-000000001002";
    const tagId = "00000000-0000-4000-8000-000000002001";
    const secondTagId = "00000000-0000-4000-8000-000000002002";
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            {
              created_at: "2026-01-01T00:00:00.000Z",
              icon_url: null,
              id: merchantId,
              name: "LIFE",
              note: null,
              sort_order: 0,
              website_url: null,
            },
          ],
        },
        {
          data: [
            {
              alias: "来福",
              created_at: "2026-01-01T00:00:00.000Z",
              id: aliasId,
              merchant_id: merchantId,
              sort_order: 0,
            },
          ],
        },
        {
          data: [
            { icon: "supermarket", id: tagId, name: "超市", sort_order: 0 },
            {
              icon: "convenience-store",
              id: secondTagId,
              name: "便利店",
              sort_order: 1,
            },
          ],
        },
        {
          data: [
            { merchant_id: merchantId, tag_id: secondTagId },
            { merchant_id: merchantId, tag_id: tagId },
          ],
        },
      ],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(repository.listActive(ledgerId)).resolves.toMatchObject({
      merchants: [
        {
          aliases: [{ id: aliasId }],
          id: merchantId,
          tags: [
            { id: tagId, merchant_count: 1 },
            { id: secondTagId, merchant_count: 1 },
          ],
        },
      ],
      tags: [
        { id: tagId, merchant_count: 1 },
        { id: secondTagId, merchant_count: 1 },
      ],
    });
    expect(supabase.queries[1].table).toBe("merchant_alias");
  });

  it("交易历史用按 ID 查询不会排除已归档商家", async () => {
    const supabase = createSupabaseMock({ queryResponses: [{ data: [] }] });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    await repository.findSummariesByIds(ledgerId, [merchantId]);

    expect(supabase.queries[0].calls).toContainEqual({
      args: ["id", [merchantId]],
      method: "in",
    });
    expect(supabase.queries[0].calls).not.toContainEqual({
      args: ["is_archived", false],
      method: "eq",
    });
  });

  it("更新商家只命中当前账本中的未归档记录", async () => {
    const supabase = createSupabaseMock({ rpcResponse: { data: true } });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.updateMerchant({
        addedAliases: [],
        archivedAliasIds: [],
        preferredAlias: null,
        iconUrl: null,
        ledgerId,
        merchantId,
        name: "ライフ",
        note: null,
        siteUrl: null,
        userId,
      }),
    ).resolves.toBe(true);

    expect(supabase.rpc).toHaveBeenCalledWith("update_merchant_with_tags", {
      p_added_aliases: [],
      p_archived_alias_ids: [],
      p_preferred_alias: null,
      p_icon_url: null,
      p_ledger_id: ledgerId,
      p_merchant_id: merchantId,
      p_name: "ライフ",
      p_note: null,
      p_tag_ids: [],
      p_website_url: null,
    });
  });

  it("通过 RPC 原子创建商家并返回新商家 id", async () => {
    const newMerchantId = "00000000-0000-4000-8000-000000002099";
    const supabase = createSupabaseMock({
      rpcResponse: { data: newMerchantId },
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.createMerchant({
        iconUrl: null,
        ledgerId,
        name: "LIFE",
        note: null,
        siteUrl: null,
        userId,
      }),
    ).resolves.toBe(newMerchantId);
    expect(supabase.rpc).toHaveBeenLastCalledWith(
      "create_merchant_with_tags",
      expect.objectContaining({ p_added_aliases: [], p_preferred_alias: null }),
    );

    await repository.createMerchant({
      addedAliases: ["来福"],
      iconUrl: null,
      ledgerId,
      name: "LIFE",
      note: null,
      preferredAlias: "来福",
      siteUrl: null,
      userId,
    });
    expect(supabase.rpc).toHaveBeenLastCalledWith(
      "create_merchant_with_tags",
      expect.objectContaining({
        p_added_aliases: ["来福"],
        p_preferred_alias: "来福",
      }),
    );
  });

  it("正式名重复会返回「已有同名商家」的 ConflictError", async () => {
    const supabase = createSupabaseMock({
      rpcResponse: {
        error: { code: "23505", message: "merchant_active_name_unique" },
      },
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    const operation = repository.createMerchant({
      iconUrl: null,
      ledgerId,
      name: "LIFE",
      note: null,
      siteUrl: null,
      userId,
    });

    await expect(operation).rejects.toMatchObject({
      code: merchantErrorCodes.nameDuplicate,
      message: "账本里已经有同名的商家，请换个名称。",
    });
    await expect(operation).rejects.toBeInstanceOf(ConflictError);
  });

  it("其他唯一约束冲突仍返回新增失败", async () => {
    const supabase = createSupabaseMock({
      rpcResponse: {
        error: { code: "23505", message: "some_other_unique" },
      },
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    const operation = repository.createMerchant({
      iconUrl: null,
      ledgerId,
      name: "LIFE",
      note: null,
      siteUrl: null,
      userId,
    });

    await expect(operation).rejects.toMatchObject({ code: "create_failed" });
    await expect(operation).rejects.toBeInstanceOf(ConflictError);
  });

  it("已有别名重复返回安全的 409 冲突错误，且不泄露数据库信息", async () => {
    const supabase = createSupabaseMock({
      rpcResponse: {
        error: {
          code: "22023",
          details: "merchant_alias_duplicate",
          message: "private detail",
        },
      },
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );
    const operation = repository.updateMerchant({
      addedAliases: ["来福"],
      archivedAliasIds: [],
      preferredAlias: "来福",
      iconUrl: null,
      ledgerId,
      merchantId,
      name: "LIFE",
      note: null,
      siteUrl: null,
      userId,
    });

    await expect(operation).rejects.toMatchObject({
      code: merchantErrorCodes.aliasDuplicate,
      message: merchantErrorMessages[merchantErrorCodes.aliasDuplicate],
    });
    await expect(operation).rejects.toBeInstanceOf(ConflictError);
  });

  it.each(["merchant_alias_invalid", "merchant_preferred_invalid"])(
    "别名参数无效时按校验错误处理：%s",
    async (details) => {
      const supabase = createSupabaseMock({
        rpcResponse: {
          error: { code: "22023", details, message: "private detail" },
        },
      });
      const repository = createSupabaseMerchantRepository(
        supabase.client as never,
        createLogger(),
      );
      const merchantInput = {
        addedAliases: [],
        preferredAlias: null,
        iconUrl: null,
        ledgerId,
        name: "LIFE",
        note: null,
        siteUrl: null,
        userId,
      };
      // 新增与编辑共用同一套别名校验错误。
      for (const operation of [
        repository.createMerchant(merchantInput),
        repository.updateMerchant({
          ...merchantInput,
          archivedAliasIds: [],
          merchantId,
        }),
      ]) {
        await expect(operation).rejects.toMatchObject({
          code: merchantErrorCodes.aliasInvalid,
          message: merchantErrorMessages[merchantErrorCodes.aliasInvalid],
        });
        await expect(operation).rejects.toBeInstanceOf(ValidationError);
      }
    },
  );

  it.each([
    {
      details: "merchant_tag_link_invalid",
      invoke: (
        repository: ReturnType<typeof createSupabaseMerchantRepository>,
      ) =>
        repository.createMerchant({
          iconUrl: null,
          ledgerId,
          name: "LIFE",
          note: null,
          siteUrl: null,
          tagIds: [merchantId],
          userId,
        }),
      operation: "新增",
    },
    {
      details: "merchant_tags_invalid",
      invoke: (
        repository: ReturnType<typeof createSupabaseMerchantRepository>,
      ) =>
        repository.updateMerchant({
          addedAliases: [],
          archivedAliasIds: [],
          preferredAlias: null,
          iconUrl: null,
          ledgerId,
          merchantId,
          name: "LIFE",
          note: null,
          siteUrl: null,
          tagIds: [merchantId],
          userId,
        }),
      operation: "更新",
    },
  ])(
    "商家$operation时无效标签会转换为 ValidationError",
    async ({ details, invoke }) => {
      const supabase = createSupabaseMock({
        rpcResponse: {
          error: {
            code: "22023",
            details: `  ${details}\n`,
            message: "private detail",
          },
        },
      });
      const repository = createSupabaseMerchantRepository(
        supabase.client as never,
        createLogger(),
      );

      const operation = invoke(repository);

      await expect(operation).rejects.toMatchObject({
        code: merchantErrorCodes.merchantTagInvalid,
        message: merchantErrorMessages[merchantErrorCodes.merchantTagInvalid],
      });
      await expect(operation).rejects.toBeInstanceOf(ValidationError);
    },
  );

  it.each([
    {
      code: merchantErrorCodes.authRequired,
      details: "auth_required",
      errorType: AuthenticationError,
      message: sharedErrorMessages.authRequired,
    },
    {
      code: merchantErrorCodes.permissionDenied,
      details: "permission_denied",
      errorType: AuthorizationError,
      message: merchantErrorMessages[merchantErrorCodes.permissionDenied],
    },
  ])(
    "RPC 的 $details 会转换为对应访问错误",
    async ({ code, details, errorType, message }) => {
      const supabase = createSupabaseMock({
        rpcResponse: {
          error: { code: "42501", details, message: "private detail" },
        },
      });
      const repository = createSupabaseMerchantRepository(
        supabase.client as never,
        createLogger(),
      );

      const operation = repository.createTag({
        icon: "supermarket",
        ledgerId,
        name: "超市",
      });

      await expect(operation).rejects.toMatchObject({ code, message });
      await expect(operation).rejects.toBeInstanceOf(errorType);
    },
  );

  it("无 detail 的 42501 触发器错误会转换为 AuthorizationError", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { error: { code: "42501", message: "private permission detail" } },
      ],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    const operation = repository.updateTag({
      icon: "supermarket",
      ledgerId,
      name: "超市",
      tagId: merchantId,
    });

    await expect(operation).rejects.toMatchObject({
      code: merchantErrorCodes.permissionDenied,
      message: merchantErrorMessages[merchantErrorCodes.permissionDenied],
    });
    await expect(operation).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("Supabase 错误会记录并转换为安全的 RepositoryError", async () => {
    const logger = createLogger();
    const supabase = createSupabaseMock({
      queryResponses: [{ error: { code: "XX000", message: "private detail" } }],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      logger,
    );

    await expect(repository.listActive(ledgerId)).rejects.toBeInstanceOf(
      RepositoryError,
    );
    expect(logger.error).toHaveBeenCalledWith(
      "[merchant] failed to load merchants",
      expect.objectContaining({ databaseCode: "XX000", ledgerId }),
    );
  });

  it("读取当前账本未归档标签并按排序返回", async () => {
    const tagId = "00000000-0000-4000-8000-000000002001";
    const secondMerchantId = "00000000-0000-4000-8000-000000001002";
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            { icon: "supermarket", id: tagId, name: "超市", sort_order: 0 },
          ],
        },
        { data: [{ id: merchantId }, { id: secondMerchantId }] },
        {
          data: [
            { merchant_id: merchantId, tag_id: tagId },
            { merchant_id: secondMerchantId, tag_id: tagId },
          ],
        },
      ],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    const operation = repository.listActiveTags(ledgerId);

    expect(supabase.queries.map((query) => query.table)).toEqual([
      "merchant_tags",
      "merchant",
    ]);
    await expect(operation).resolves.toEqual([
      {
        icon: "supermarket",
        id: tagId,
        merchant_count: 2,
        name: "超市",
        sort_order: 0,
      },
    ]);
    expect(supabase.queries[0].calls).toEqual(
      expect.arrayContaining([
        { args: ["ledger_id", ledgerId], method: "eq" },
        { args: ["is_archived", false], method: "eq" },
      ]),
    );
    expect(supabase.queries[1].calls).toEqual(
      expect.arrayContaining([
        { args: ["ledger_id", ledgerId], method: "eq" },
        { args: ["is_archived", false], method: "eq" },
      ]),
    );
    expect(supabase.queries[2].calls).toContainEqual({
      args: ["merchant_id", [merchantId, secondMerchantId]],
      method: "in",
    });
  });

  it("记账用商家候选带上搜索文本、商家分类与分类商家数", async () => {
    const tagId = "00000000-0000-4000-8000-000000002001";
    const secondMerchantId = "00000000-0000-4000-8000-000000001002";
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            {
              active_records: [{ id: "record-1" }],
              icon_url: null,
              id: merchantId,
              name: "LIFE",
              note: "家附近的超市",
            },
            {
              active_records: [],
              icon_url: null,
              id: secondMerchantId,
              name: "星巴克",
              note: null,
            },
          ],
        },
        {
          data: [
            { icon: "supermarket", id: tagId, name: "超市", sort_order: 0 },
          ],
        },
        {
          data: [
            { merchant_id: merchantId, alias: "来福", is_preferred: true },
            { merchant_id: merchantId, alias: "ライフ", is_preferred: false },
          ],
        },
        { data: [{ merchant_id: merchantId, tag_id: tagId }] },
      ],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    const tag = {
      icon: "supermarket",
      id: tagId,
      merchant_count: 1,
      name: "超市",
      sort_order: 0,
    };
    await expect(
      repository.listActiveSummariesWithTags(ledgerId),
    ).resolves.toEqual({
      merchants: [
        {
          hasTransactions: true,
          icon_url: null,
          id: merchantId,
          name: "来福",
          searchTexts: [
            { kind: "formal", text: "LIFE" },
            { kind: "alias", text: "来福" },
            { kind: "alias", text: "ライフ" },
            { kind: "note", text: "家附近的超市" },
          ],
          tags: [tag],
        },
        {
          hasTransactions: false,
          icon_url: null,
          id: secondMerchantId,
          name: "星巴克",
          searchTexts: [{ kind: "formal", text: "星巴克" }],
          tags: [],
        },
      ],
      tags: [tag],
    });
    expect(supabase.queries[0].calls).toEqual(
      expect.arrayContaining([
        {
          method: "select",
          args: [
            "id, name, icon_url, note, active_records:transaction_record!transaction_record_merchant_same_ledger_fk(id)",
          ],
        },
        { method: "eq", args: ["active_records.status", "active"] },
        { method: "limit", args: [1, { referencedTable: "active_records" }] },
      ]),
    );
    expect(supabase.queries[2].calls).toEqual(
      expect.arrayContaining([
        { method: "in", args: ["merchant_id", [merchantId, secondMerchantId]] },
        { method: "eq", args: ["is_archived", false] },
      ]),
    );
    expect(supabase.queries[2].calls).not.toContainEqual({
      method: "eq",
      args: ["is_preferred", true],
    });
    expect(supabase.queries.map((query) => query.table)).toEqual([
      "merchant",
      "merchant_tags",
      "merchant_alias",
      "merchant_tag_links",
    ]);
  });

  it("标签计数所需的商家查询失败时返回统一的标签列表错误", async () => {
    const tagId = "00000000-0000-4000-8000-000000002001";
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            { icon: "supermarket", id: tagId, name: "超市", sort_order: 0 },
          ],
        },
        { error: { code: "XX000", message: "private detail" } },
      ],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    const operation = repository.listActiveTags(ledgerId);

    await expect(operation).rejects.toMatchObject({
      code: merchantErrorCodes.merchantTagListFailed,
      message: getMerchantErrorMessage(
        merchantErrorCodes.merchantTagListFailed,
      ),
    });
    await expect(operation).rejects.toBeInstanceOf(RepositoryError);
  });

  it("标签校验只读取当前账本未归档标签 ID", async () => {
    const tagId = "00000000-0000-4000-8000-000000002001";
    const supabase = createSupabaseMock({
      queryResponses: [{ data: [{ id: tagId }] }],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(repository.listActiveTagIds(ledgerId)).resolves.toEqual([
      tagId,
    ]);
    expect(supabase.queries).toHaveLength(1);
    expect(supabase.queries[0].calls).toEqual(
      expect.arrayContaining([
        { args: ["id"], method: "select" },
        { args: ["ledger_id", ledgerId], method: "eq" },
        { args: ["is_archived", false], method: "eq" },
      ]),
    );
  });

  it("通过 RPC 原子创建商家标签", async () => {
    const tagId = "00000000-0000-4000-8000-000000002001";
    const supabase = createSupabaseMock({ rpcResponse: { data: tagId } });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.createTag({ icon: "supermarket", ledgerId, name: "超市" }),
    ).resolves.toBe(tagId);

    expect(supabase.rpc).toHaveBeenCalledWith("create_merchant_tag", {
      p_icon: "supermarket",
      p_ledger_id: ledgerId,
      p_name: "超市",
    });
  });

  it("读取单个商家时只查询该商家关联的标签", async () => {
    const tagId = "00000000-0000-4000-8000-000000002001";
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: {
            created_at: "2026-01-01T00:00:00.000Z",
            icon_url: null,
            id: merchantId,
            name: "LIFE",
            note: null,
            sort_order: 0,
            website_url: null,
          },
        },
        { data: [] },
        { data: [{ merchant_id: merchantId, tag_id: tagId }] },
        {
          data: [
            { icon: "supermarket", id: tagId, name: "超市", sort_order: 0 },
          ],
        },
      ],
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.findActiveMerchantData(ledgerId, merchantId),
    ).resolves.toMatchObject({
      id: merchantId,
      tags: [{ id: tagId }],
    });
    expect(supabase.queries[3].table).toBe("merchant_tags");
    expect(supabase.queries[3].calls).toContainEqual({
      args: ["id", [tagId]],
      method: "in",
    });
  });

  it.each([
    {
      databaseCode: "22023",
      code: merchantErrorCodes.merchantTagOrderInvalid,
      details: "merchant_tag_order_invalid",
      errorType: ValidationError,
      message:
        merchantErrorMessages[merchantErrorCodes.merchantTagOrderInvalid],
    },
    {
      databaseCode: "22023",
      code: merchantErrorCodes.merchantTagSetInvalid,
      details: "merchant_tag_set_invalid",
      errorType: ConflictError,
      message: merchantErrorMessages[merchantErrorCodes.merchantTagSetInvalid],
    },
    {
      databaseCode: "P0002",
      code: merchantErrorCodes.ledgerInvalid,
      details: "ledger_not_found",
      errorType: NotFoundError,
      message: merchantErrorMessages[merchantErrorCodes.ledgerInvalid],
    },
    {
      databaseCode: "P0001",
      code: merchantErrorCodes.merchantTagReorderFailed,
      details: "merchant_tag_write_failed",
      errorType: ConflictError,
      message:
        merchantErrorMessages[merchantErrorCodes.merchantTagReorderFailed],
    },
  ])(
    "标签排序 RPC 的 $details 会转换为对应业务错误",
    async ({ code, databaseCode, details, errorType, message }) => {
      const supabase = createSupabaseMock({
        rpcResponse: {
          error: {
            code: databaseCode,
            details: ` ${details}\n`,
            message: "private detail",
          },
        },
      });
      const repository = createSupabaseMerchantRepository(
        supabase.client as never,
        createLogger(),
      );

      const operation = repository.reorderTags(ledgerId, [merchantId]);

      await expect(operation).rejects.toMatchObject({ code, message });
      await expect(operation).rejects.toBeInstanceOf(errorType);
    },
  );
});

describe("reorder", () => {
  it("提交当前账本和完整顺序到原子 RPC", async () => {
    const supabase = createSupabaseMock();
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );
    await repository.reorder(ledgerId, [merchantId]);
    expect(supabase.client.rpc).toHaveBeenCalledWith("reorder_merchants", {
      p_ledger_id: ledgerId,
      p_merchant_ids: [merchantId],
    });
  });
  it.each([
    ["merchant_order_invalid", "22023", ValidationError],
    ["merchant_set_invalid", "22023", ConflictError],
    ["merchant_write_failed", "P0001", ConflictError],
    ["permission_denied", "42501", AuthorizationError],
    ["auth_required", "42501", AuthenticationError],
    ["ledger_not_found", "P0002", NotFoundError],
    ["private detail", "XX000", RepositoryError],
  ])("将 RPC %s 转换为安全应用错误", async (details, code, errorType) => {
    const supabase = createSupabaseMock({
      rpcResponse: { error: { code, details, message: "private SQL" } },
    });
    const logger = createLogger();
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      logger,
    );
    const result = repository.reorder(ledgerId, [merchantId]);
    await expect(result).rejects.toBeInstanceOf(errorType);
    await expect(result).rejects.not.toHaveProperty("message", "private SQL");
    expect(logger.error).toHaveBeenCalled();
  });

  it("合并商家调用 merge_merchants，并把业务错误转成可显示的校验错误", async () => {
    const targetMerchantId = "00000000-0000-4000-8000-000000001003";
    const supabase = createSupabaseMock({ rpcResponse: { data: true } });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.mergeMerchants({
        ledgerId,
        name: "西松屋",
        sourceMerchantId: merchantId,
        targetMerchantId,
      }),
    ).resolves.toBe(true);
    expect(supabase.rpc).toHaveBeenCalledWith("merge_merchants", {
      p_ledger_id: ledgerId,
      p_name: "西松屋",
      p_source_merchant_id: merchantId,
      p_target_merchant_id: targetMerchantId,
    });

    const failing = createSupabaseMerchantRepository(
      createSupabaseMock({
        rpcResponse: {
          error: {
            code: "22023",
            details: "merchant_merge_note_too_long",
            message: "merchant_merge_note_too_long",
          },
        },
      }).client as never,
      createLogger(),
    );
    await expect(
      failing.mergeMerchants({
        ledgerId,
        name: "西松屋",
        sourceMerchantId: merchantId,
        targetMerchantId,
      }),
    ).rejects.toMatchObject({
      code: merchantErrorCodes.merchantMergeNoteTooLong,
      message: getMerchantErrorMessage(
        merchantErrorCodes.merchantMergeNoteTooLong,
      ),
    });
  });

  it("记录笔数按商家 id 返回", async () => {
    const supabase = createSupabaseMock({
      rpcResponse: { data: [{ merchant_id: merchantId, record_count: 3 }] },
    });
    const repository = createSupabaseMerchantRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(repository.listRecordCounts(ledgerId)).resolves.toEqual(
      new Map([[merchantId, 3]]),
    );
    expect(supabase.rpc).toHaveBeenCalledWith("list_merchant_record_counts", {
      p_ledger_id: ledgerId,
    });
  });
});
