// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "test/supabaseMock";
import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import { createMerchantPresetRepository } from "./merchantPresetRepository";

const payload = { merchants: [], merchantTags: [] };
function setup(options: Parameters<typeof createSupabaseMock>[0]) {
  const supabase = createSupabaseMock(options);
  const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn() };
  return {
    supabase,
    logger,
    repository: createMerchantPresetRepository(
      supabase.client as never,
      logger,
    ),
  };
}
describe("merchantPresetRepository", () => {
  it("读取当前默认币种，并独立分页读取账本有效商家的正式名与有效别名", async () => {
    const { repository, supabase } = setup({
      queryResponses: [
        { data: { living_region: "jp" } },
        { data: [{ name: "Brand" }] },
        { data: [] },
        { data: [{ alias: "Alias" }] },
        { data: [] },
      ],
    });
    await expect(repository.getRegion("ledger")).resolves.toBe("jp");
    await expect(repository.listExistingNames("ledger")).resolves.toEqual({
      names: ["Brand"],
      aliases: ["Alias"],
    });
    expect(supabase.queries[3]!.calls).toContainEqual({
      method: "eq",
      args: ["merchant.ledger_id", "ledger"],
    });
    for (const query of supabase.queries.filter(
      ({ table }) => table === "merchant" || table === "merchant_alias",
    )) {
      expect(query.calls).toContainEqual({
        method: "eq",
        args: ["is_archived", false],
      });
      if (query.table === "merchant_alias")
        expect(query.calls).toContainEqual({
          method: "eq",
          args: ["merchant.is_archived", false],
        });
    }
  });
  it("调用单个原子 RPC 并保留数据库实际新增数量", async () => {
    const { repository, supabase } = setup({ rpcResponse: { data: 2 } });
    await expect(repository.add({ ledgerId: "ledger", payload })).resolves.toBe(
      2,
    );
    expect(supabase.rpc).toHaveBeenCalledWith("add_merchant_presets", {
      p_ledger_id: "ledger",
      p_payload: {
        accounts: [],
        multiAccountPaymentEnabled: false,
        specialStatusEnabled: false,
        ...payload,
      },
    });
  });
  it.each([
    ["auth_required", AuthenticationError],
    ["permission_denied", AuthorizationError],
    ["merchant_preset_invalid", ValidationError],
  ])("仅精确匹配 RPC detail 转换业务异常：%s", async (details, type) => {
    const { repository } = setup({
      rpcResponse: { error: { details, message: "private SQL" } },
    });
    await expect(
      repository.add({ ledgerId: "ledger", payload }),
    ).rejects.toBeInstanceOf(type);
  });
  it("原始 message 不能冒充业务 detail，返回安全持久层错误", async () => {
    const { repository, logger } = setup({
      rpcResponse: { error: { message: "merchant_preset_invalid" } },
    });
    await expect(
      repository.add({ ledgerId: "ledger", payload }),
    ).rejects.toBeInstanceOf(RepositoryError);
    expect(logger.error).toHaveBeenCalled();
  });
  it("读取失败不伪装为空名称集合", async () => {
    const { repository } = setup({
      queryResponses: [{ error: { message: "private SQL" } }],
    });
    await expect(repository.listExistingNames("ledger")).rejects.toMatchObject({
      code: "merchant_preset_load_failed",
      message: "预设商家读取失败，请稍后重试。",
    });
  });
  describe("mergeIntoPreset #1250", () => {
    const input = {
      ledgerId: "ledger",
      name: "西松屋",
      payload,
      sourceMerchantId: "source",
    };

    it("用同一个补齐后的 payload 调用同事务合并 RPC", async () => {
      const { repository, supabase } = setup({ rpcResponse: { data: true } });
      await expect(repository.mergeIntoPreset(input)).resolves.toBe(true);
      expect(supabase.rpc).toHaveBeenCalledWith("merge_merchant_into_preset", {
        p_ledger_id: "ledger",
        p_name: "西松屋",
        p_payload: {
          accounts: [],
          multiAccountPaymentEnabled: false,
          specialStatusEnabled: false,
          ...payload,
        },
        p_source_merchant_id: "source",
      });
    });

    it("预设已被添加（RPC 返回 false）时返回 false", async () => {
      const { repository } = setup({ rpcResponse: { data: false } });
      await expect(repository.mergeIntoPreset(input)).resolves.toBe(false);
    });

    it.each([
      ["merchant_merge_name_invalid", ValidationError],
      ["merchant_merge_note_too_long", ValidationError],
      ["merchant_merge_invalid", ValidationError],
      ["merchant_merge_failed", ConflictError],
      ["merchant_preset_invalid", ValidationError],
    ])("合并的业务错误：%s", async (details, type) => {
      const { repository } = setup({
        rpcResponse: { error: { details, message: "private SQL" } },
      });
      await expect(repository.mergeIntoPreset(input)).rejects.toBeInstanceOf(
        type,
      );
    });
  });
});
