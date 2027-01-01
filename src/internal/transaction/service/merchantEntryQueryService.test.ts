// @vitest-environment node
import { repeatItem, repeatRecord } from "test/mocks/merchantRepeat";
import { offsetEntry } from "test/mocks/transactionOffsetEntry";
import { describe, expect, it, vi } from "vitest";
import {
  AuthenticationError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import { createMerchantEntryQueryService } from "./merchantEntryQueryService";
const ledgerId = "00000000-0000-4000-8000-000000000001";
const merchantId = "00000000-0000-4000-8000-000000000002";
function setup(userId: string | null = "user") {
  const ledgerAccessService = {
    getActiveMemberRole: vi.fn().mockResolvedValue("owner"),
  };
  const merchantQueryService = {
    findSummariesByIds: vi.fn().mockResolvedValue([{ id: merchantId }]),
  };
  const repository = {
    loadOffsetEntry: vi.fn().mockResolvedValue(null),
    loadFrequentMerchantCounts: vi
      .fn()
      .mockResolvedValue([{ merchantId, recordCount: 50 }]),
    loadMerchantHistory: vi.fn().mockResolvedValue([]),
    loadItemNoteCategories: vi
      .fn()
      .mockResolvedValue([{ note: "おにぎり", categoryId: merchantId }]),
    loadMerchantItemHistory: vi.fn().mockResolvedValue([]),
    loadMerchantRepeatRecords: vi.fn().mockResolvedValue([]),
  };
  return {
    repository,
    ledgerAccessService,
    merchantQueryService,
    service: createMerchantEntryQueryService({
      currentUserId: userId,
      ledgerAccessService,
      merchantQueryService,
      repository,
    }),
  };
}
describe("merchantEntryQueryService", () => {
  it("验证账本 active 身份并使用常量读取商家排行及最近样本，无历史返回空结果", async () => {
    const { service, repository, ledgerAccessService, merchantQueryService } =
      setup();
    expect(await service.getFrequentMerchants({ ledgerId })).toEqual([
      { merchantId, recordCount: 50 },
    ]);
    expect(
      await service.getMerchantSuggestions({ ledgerId, merchantId }),
    ).toEqual({
      recommendedAccountIds: [],
      automaticCategoryIds: [],
      quickAmounts: [],
    });
    expect(repository.loadFrequentMerchantCounts).toHaveBeenCalledWith(
      ledgerId,
      24,
    );
    expect(repository.loadMerchantHistory).toHaveBeenCalledWith(
      ledgerId,
      merchantId,
      20,
    );
    expect(ledgerAccessService.getActiveMemberRole).toHaveBeenCalledWith({
      ledgerId,
      userId: "user",
    });
    expect(merchantQueryService.findSummariesByIds).toHaveBeenCalledWith({
      ledgerId,
      merchantIds: [merchantId],
    });
  });
  it("正常样本返回统计结果", async () => {
    const { service, repository } = setup();
    repository.loadMerchantHistory.mockResolvedValue([
      {
        id: "r",
        payments: [
          { accountId: "account", currency: "JPY", isArchived: false },
        ],
        items: [{ categoryId: "food", amount: "123" }],
      },
    ]);
    expect(
      (await service.getMerchantSuggestions({ ledgerId, merchantId }))
        .recommendedAccountIds,
    ).toEqual(["account"]);
  });
  it("未登录拒绝两个查询，且不读取数据", async () => {
    const { service, repository } = setup(null);
    await expect(
      service.getFrequentMerchants({ ledgerId }),
    ).rejects.toBeInstanceOf(AuthenticationError);
    await expect(
      service.getMerchantSuggestions({ ledgerId, merchantId }),
    ).rejects.toBeInstanceOf(AuthenticationError);
    expect(repository.loadMerchantHistory).not.toHaveBeenCalled();
    expect(repository.loadFrequentMerchantCounts).not.toHaveBeenCalled();
  });
  it("无 active 成员身份拒绝两个查询", async () => {
    const { service, ledgerAccessService, repository, merchantQueryService } =
      setup();
    ledgerAccessService.getActiveMemberRole.mockResolvedValue(null);
    await expect(
      service.getFrequentMerchants({ ledgerId }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      service.getMerchantSuggestions({ ledgerId, merchantId }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(repository.loadFrequentMerchantCounts).not.toHaveBeenCalled();
    expect(merchantQueryService.findSummariesByIds).not.toHaveBeenCalled();
  });
  it("服务直接调用也校验所有输入 UUID", async () => {
    const { service, ledgerAccessService } = setup();
    await expect(
      service.getFrequentMerchants({ ledgerId: "bad" }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      service.getMerchantSuggestions({ ledgerId, merchantId: "bad" }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      service.getMerchantSuggestions({ ledgerId: "bad", merchantId }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(ledgerAccessService.getActiveMemberRole).not.toHaveBeenCalled();
  });
  it("商家不属于指定账本时拒绝读取历史", async () => {
    const { service, repository, merchantQueryService } = setup();
    merchantQueryService.findSummariesByIds.mockResolvedValue([]);
    await expect(
      service.getMerchantSuggestions({ ledgerId, merchantId }),
    ).rejects.toMatchObject({ code: "merchant_invalid" });
    expect(repository.loadMerchantHistory).not.toHaveBeenCalled();
  });
});

describe("getMerchantRepeatPatterns", () => {
  it("默认按近 3 个月读取并汇总成订单种类（#1542）", async () => {
    const { service, repository, ledgerAccessService } = setup();
    repository.loadMerchantRepeatRecords.mockResolvedValue([
      repeatRecord("r1", [repeatItem("diaper", "纸尿裤")], { amount: "3280" }),
      repeatRecord("r2", [repeatItem("formula")]),
      repeatRecord("r3", [repeatItem("diaper", "纸尿裤")]),
    ]);
    const result = await service.getMerchantRepeatPatterns({
      ledgerId,
      merchantId,
    });
    expect(result.period).toBe("3m");
    expect(
      result.patterns.map(({ amount, count, latestRecordId }) => ({
        amount,
        count,
        latestRecordId,
      })),
    ).toEqual([
      { amount: "3280", count: 2, latestRecordId: "r1" },
      { amount: "1000", count: 1, latestRecordId: "r2" },
    ]);
    expect(repository.loadMerchantRepeatRecords).toHaveBeenCalledWith(
      ledgerId,
      merchantId,
      3,
      1000,
    );
    expect(ledgerAccessService.getActiveMemberRole).toHaveBeenCalledWith({
      ledgerId,
      userId: "user",
    });
  });
  it.each([
    ["1m", 1],
    ["1y", 12],
  ] as const)("参考范围 %s 读取近 %i 个月", async (period, months) => {
    const { service, repository } = setup();
    await service.getMerchantRepeatPatterns({ ledgerId, merchantId, period });
    expect(repository.loadMerchantRepeatRecords).toHaveBeenCalledWith(
      ledgerId,
      merchantId,
      months,
      1000,
    );
  });
  it("输入无效、非成员、商家不属于账本时不读取记录", async () => {
    const { service, repository, ledgerAccessService, merchantQueryService } =
      setup();
    await expect(
      service.getMerchantRepeatPatterns({ ledgerId, merchantId: "bad" }),
    ).rejects.toBeInstanceOf(ValidationError);
    merchantQueryService.findSummariesByIds.mockResolvedValueOnce([]);
    await expect(
      service.getMerchantRepeatPatterns({ ledgerId, merchantId }),
    ).rejects.toMatchObject({ code: "merchant_invalid" });
    ledgerAccessService.getActiveMemberRole.mockResolvedValue(null);
    await expect(
      service.getMerchantRepeatPatterns({ ledgerId, merchantId }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(repository.loadMerchantRepeatRecords).not.toHaveBeenCalled();
  });
  it("未登录时拒绝", async () => {
    const { service } = setup(null);
    await expect(
      service.getMerchantRepeatPatterns({ ledgerId, merchantId }),
    ).rejects.toBeInstanceOf(AuthenticationError);
  });
});

it("来源预填要求写权限，且无效标识不读取数据库", async () => {
  const { service, repository, ledgerAccessService } = setup();
  expect(
    await service.getOffsetEntry({ ledgerId, recordId: "bad", kind: "refund" }),
  ).toBeNull();
  expect(repository.loadOffsetEntry).not.toHaveBeenCalled();
  repository.loadOffsetEntry.mockResolvedValue({
    entry: offsetEntry,
    merchantHistory: [],
  });
  ledgerAccessService.getActiveMemberRole.mockResolvedValue("viewer");
  expect(
    await service.getOffsetEntry({
      ledgerId,
      recordId: merchantId,
      kind: "refund",
    }),
  ).toBeNull();
  ledgerAccessService.getActiveMemberRole.mockResolvedValue("member");
  await service.getOffsetEntry({
    ledgerId,
    recordId: merchantId,
    kind: "refund",
  });
  expect(repository.loadOffsetEntry).toHaveBeenCalledWith(
    ledgerId,
    merchantId,
    "refund",
  );
});

it.each([
  [
    "优先采用推荐列表里的第一个同币种账户",
    [{ accountId: "recommended", currency: "JPY", isArchived: false }],
    "recommended",
  ],
  [
    "跳过推荐列表里币种不一致的账户",
    [
      { accountId: "other-currency", currency: "THB", isArchived: false },
      { accountId: "same-currency", currency: "JPY", isArchived: false },
    ],
    "same-currency",
  ],
  [
    "没有同币种推荐账户时回退原付款账户",
    [{ accountId: "other-currency", currency: "THB", isArchived: false }],
    "paypay",
  ],
  ["没有商家历史时回退原付款账户", [], "paypay"],
  [
    "已归档的推荐账户不采用",
    [{ accountId: "archived", currency: "JPY", isArchived: true }],
    "paypay",
  ],
  [
    "仅在商家的前三个推荐账户中选择",
    [
      { accountId: "a", currency: "THB", isArchived: false },
      { accountId: "b", currency: "USD", isArchived: false },
      { accountId: "c", currency: "CNY", isArchived: false },
      { accountId: "d", currency: "JPY", isArchived: false },
    ],
    "paypay",
  ],
])("%s", async (_label, payments, expected) => {
  const { service, repository } = setup();
  repository.loadOffsetEntry.mockResolvedValue({
    entry: offsetEntry,
    merchantHistory: [{ id: "history", items: [], payments }],
  });
  expect(
    (
      await service.getOffsetEntry({
        ledgerId,
        recordId: merchantId,
        kind: "refund",
      })
    )?.accountId,
  ).toBe(expected);
});

it.each([
  {
    name: "退款采用原商家的历史退款商家",
    kind: "refund" as const,
    merchantId: "history-refund",
  },
  {
    name: "退款无历史时保留原商家回退",
    kind: "refund" as const,
    merchantId: "seven",
  },
  {
    name: "报销采用原商家的历史报销商家",
    kind: "reimbursement" as const,
    merchantId: "history-reimbursement",
  },
  {
    name: "报销原商家无历史时保留账本推荐",
    kind: "reimbursement" as const,
    merchantId: "ledger-reimbursement",
  },
  {
    name: "报销完全无历史时保持商家为空，不误带出候选商家",
    kind: "reimbursement" as const,
    merchantId: null,
  },
])("$name", async ({ kind, merchantId: recommendedMerchantId }) => {
  const { service, repository } = setup();
  repository.loadOffsetEntry.mockResolvedValue({
    entry: { ...offsetEntry, kind, merchantId: recommendedMerchantId },
    merchantHistory: [],
  });
  const result = await service.getOffsetEntry({
    ledgerId,
    recordId: merchantId,
    kind,
  });
  expect(result?.merchantId).toBe(recommendedMerchantId);
  expect(result?.accountId).toBe(offsetEntry.accountId);
});

it("按商品名查分类：去重后读取，账本成员才能查；不传商家时不读商家明细", async () => {
  const { service, repository, ledgerAccessService } = setup();
  expect(
    await service.getItemNoteCategories({
      ledgerId,
      notes: ["おにぎり", " おにぎり ", "お茶"],
    }),
  ).toEqual({
    categories: [{ note: "おにぎり", categoryId: merchantId }],
    merchantCategoryId: null,
  });
  expect(repository.loadItemNoteCategories).toHaveBeenCalledWith(ledgerId, [
    "おにぎり",
    "お茶",
  ]);
  expect(repository.loadMerchantItemHistory).not.toHaveBeenCalled();
  expect(ledgerAccessService.getActiveMemberRole).toHaveBeenCalledWith({
    ledgerId,
    userId: "user",
  });
  await expect(
    service.getItemNoteCategories({ ledgerId, notes: [""] }),
  ).rejects.toBeInstanceOf(ValidationError);
});

it("传商家时读这个商家最近 300 条明细，找相近商品名并返回最常用分类", async () => {
  const { service, repository } = setup();
  repository.loadItemNoteCategories.mockResolvedValue([]);
  repository.loadMerchantItemHistory.mockResolvedValue([
    { note: "ローストチキン( ジル", categoryId: "meat" },
    { note: "春菊", categoryId: "vegetable" },
    { note: null, categoryId: "vegetable" },
  ]);
  expect(
    await service.getItemNoteCategories({
      ledgerId,
      merchantId,
      notes: ["ローストチキン(バル"],
    }),
  ).toEqual({
    categories: [{ note: "ローストチキン(バル", categoryId: "meat" }],
    merchantCategoryId: "vegetable",
  });
  expect(repository.loadMerchantItemHistory).toHaveBeenCalledWith(
    ledgerId,
    merchantId,
    300,
  );
});
