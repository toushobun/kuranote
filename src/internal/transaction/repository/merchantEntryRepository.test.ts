// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { RepositoryError } from "internal/shared/errors/appError";
import { repeatItem, repeatRecord } from "test/mocks/merchantRepeat";
import { createMerchantEntryRepository } from "./merchantEntryRepository";
function setup(data: unknown = null, error: unknown = null) {
  const rpc = vi.fn().mockResolvedValue({ data, error });
  const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
  return {
    rpc,
    logger,
    repository: createMerchantEntryRepository({ rpc } as never, logger),
  };
}
describe("merchantEntryRepository", () => {
  it("排行 RPC 传入账本和上限并转换 bigint 计数", async () => {
    const { rpc, repository } = setup([
      { merchant_id: "merchant", record_count: "123" },
    ]);
    expect(await repository.loadFrequentMerchantCounts("ledger", 8)).toEqual([
      { merchantId: "merchant", recordCount: 123 },
    ]);
    expect(rpc).toHaveBeenCalledWith("load_frequent_transaction_merchants", {
      p_ledger_id: "ledger",
      p_limit: 8,
    });
  });
  it("样本 RPC 传入商家、账本、上限并保留明细及付款", async () => {
    const data = [
      {
        id: "r",
        payments: [{ accountId: "a", currency: "JPY", isArchived: false }],
        items: [{ categoryId: "c", amount: "100" }],
      },
    ];
    const { rpc, repository } = setup(data);
    expect(
      await repository.loadMerchantHistory("ledger", "merchant", 20),
    ).toEqual(data);
    expect(rpc).toHaveBeenCalledWith("load_merchant_entry_history", {
      p_ledger_id: "ledger",
      p_merchant_id: "merchant",
      p_limit: 20,
    });
  });
  it("再记一笔 RPC 传入商家、月数、上限并原样返回记录（#1542）", async () => {
    const data = [repeatRecord("r", [repeatItem("c", "纸尿裤")])];
    const { rpc, repository } = setup(data);
    expect(
      await repository.loadMerchantRepeatRecords("ledger", "merchant", 3, 500),
    ).toEqual(data);
    expect(rpc).toHaveBeenCalledWith("load_merchant_repeat_records", {
      p_ledger_id: "ledger",
      p_merchant_id: "merchant",
      p_months: 3,
      p_limit: 500,
    });
  });
  it("无数据时返回空列表", async () => {
    const { repository } = setup();
    expect(await repository.loadFrequentMerchantCounts("ledger", 8)).toEqual(
      [],
    );
    expect(
      await repository.loadMerchantHistory("ledger", "merchant", 20),
    ).toEqual([]);
    expect(
      await repository.loadMerchantRepeatRecords("ledger", "merchant", 3, 500),
    ).toEqual([]);
  });
  it.each(["counts", "history", "repeat"])(
    "%s 查询失败记录安全日志并抛出 RepositoryError，不吞掉失败或泄露数据库消息",
    async (query) => {
      const { repository, logger } = setup(null, {
        code: "42501",
        message: "secret SQL",
      });
      const result =
        query === "counts"
          ? repository.loadFrequentMerchantCounts("ledger", 8)
          : query === "repeat"
            ? repository.loadMerchantRepeatRecords("ledger", "merchant", 3, 500)
            : repository.loadMerchantHistory("ledger", "merchant", 20);
      await expect(result).rejects.toBeInstanceOf(RepositoryError);
      await expect(result).rejects.toMatchObject({
        code: "transaction_merchant_suggestions_load_failed",
        message: "商家记账建议加载失败，请稍后重试。",
      });
      expect(JSON.stringify(logger.error.mock.calls)).not.toContain(
        "secret SQL",
      );
    },
  );
});

it("来源 RPC 传入账本、来源记录和核销类型；无数据返回 null", async () => {
  const { rpc, repository } = setup();
  expect(
    await repository.loadOffsetEntry("ledger", "record", "refund"),
  ).toBeNull();
  expect(rpc).toHaveBeenCalledWith("load_transaction_offset_entry", {
    p_ledger_id: "ledger",
    p_record_id: "record",
    p_kind: "refund",
  });
});
it("来源读取失败不作为无效入口吞掉", async () => {
  const { repository } = setup(null, { code: "XX000" });
  await expect(
    repository.loadOffsetEntry("ledger", "record", "reimbursement"),
  ).rejects.toBeInstanceOf(RepositoryError);
});
it("按商品名查分类的 RPC 传入账本与商品名", async () => {
  const { rpc, repository } = setup([
    { note: "おにぎり", categoryId: "category" },
  ]);
  expect(
    await repository.loadItemNoteCategories("ledger", ["おにぎり"]),
  ).toEqual([{ note: "おにぎり", categoryId: "category" }]);
  expect(rpc).toHaveBeenCalledWith("load_item_note_categories", {
    p_ledger_id: "ledger",
    p_notes: ["おにぎり"],
  });
});

it("商家明细 RPC 传入账本、商家与上限并转成驼峰字段", async () => {
  const { rpc, repository } = setup([
    { note: "おにぎり", category_id: "category" },
  ]);
  expect(
    await repository.loadMerchantItemHistory("ledger", "merchant", 300),
  ).toEqual([{ note: "おにぎり", categoryId: "category" }]);
  expect(rpc).toHaveBeenCalledWith("load_merchant_item_history", {
    p_ledger_id: "ledger",
    p_merchant_id: "merchant",
    p_limit: 300,
  });
});
