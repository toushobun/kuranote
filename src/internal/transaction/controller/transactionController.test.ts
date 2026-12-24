// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RequestContainer } from "internal/container";
import {
  createTransactionHandler,
  updateTransactionHandler,
  voidTransactionHandler,
} from "internal/transaction/controller/transactionController";

const mocks = vi.hoisted(() => ({ revalidateTransactionMutation: vi.fn() }));

vi.mock("internal/transaction/adapter/next/revalidate", () => ({
  revalidateTransactionMutation: mocks.revalidateTransactionMutation,
}));

const ledgerId = "00000000-0000-4000-8000-000000000032";
const accountId = "00000000-0000-4000-8000-000000000045";
const targetAccountId = "00000000-0000-4000-8000-000000000046";
const categoryId = "00000000-0000-4000-8000-000000005072";
const merchantId = "00000000-0000-4000-8000-000000001001";
const transactionRecordId = "00000000-0000-4000-8000-000000009999";
const userId = "00000000-0000-4000-8000-000000000031";
const currentLedger = {
  baseCurrency: "JPY",
  currentUserRole: "owner" as const,
  id: ledgerId,
  name: "家庭账本",
};

const normalInput = {
  accountId,
  items: [{ amount: 1200, categoryId }],
  ledgerId,
  merchantId,
  note: "午餐",
  transactionAt: "2026-07-20T01:00:00.000Z",
  type: "expense" as const,
};

const transferInput = {
  accountId,
  ledgerId,
  note: "转入储蓄",
  transactionAt: "2026-07-20T01:00:00.000Z",
  transferAmount: 3000,
  transferTargetAccountId: targetAccountId,
  type: "transfer" as const,
};

function createService() {
  return {
    createNormal: vi.fn(),
    createTransfer: vi.fn(),
    updateNormal: vi.fn(),
    updateBalanceAdjustment: vi.fn(),
    updateTransfer: vi.fn(),
    void: vi.fn(),
  } as unknown as RequestContainer["transaction"]["service"];
}

function createContext(
  validated: Partial<Record<"header" | "json" | "param" | "query", unknown>>,
  service: RequestContainer["transaction"]["service"],
  findAppliedRecordId = vi.fn().mockResolvedValue(null),
) {
  const linkedTransactionEditService = {
    updateNormal: vi.fn(),
    void: vi.fn(),
  } as RequestContainer["transaction"]["linkedTransactionEditService"];
  const getAccessibleLedger = vi.fn().mockResolvedValue(currentLedger);
  const json = vi
    .fn()
    .mockImplementation((body: unknown, status: number) => ({ body, status }));
  const valid = vi
    .fn()
    .mockImplementation(
      (target: "header" | "json" | "param" | "query") =>
        validated[target] ?? (target === "header" ? {} : undefined),
    );
  const get = vi.fn().mockImplementation((key: string) => {
    if (key === "requestDependencies") {
      return {
        auth: {
          email: "user@example.com",
          isAuthenticated: true,
          userId,
        },
      };
    }
    if (key === "container") {
      return {
        ledger: { currentLedgerService: { getAccessibleLedger } },
        transaction: {
          clientRequestService: { findAppliedRecordId },
          linkedTransactionEditService,
          service,
        },
      };
    }
    return undefined;
  });

  return {
    findAppliedRecordId,
    get,
    getAccessibleLedger,
    json,
    linkedTransactionEditService,
    req: { valid },
  };
}

describe("transactionController", () => {
  beforeEach(() => vi.clearAllMocks());

  it("创建普通交易时只调用 createNormal", async () => {
    const service = createService();
    const context = createContext({ json: normalInput }, service);

    await createTransactionHandler(
      context as unknown as Parameters<typeof createTransactionHandler>[0],
    );

    expect(service.createNormal).toHaveBeenCalledWith({
      items: normalInput.items,
      ledgerId: normalInput.ledgerId,
      merchantId: normalInput.merchantId,
      note: normalInput.note,
      payments: [{ accountId, amount: null }],
      transactionAt: normalInput.transactionAt,
      type: normalInput.type,
    });
    expect(service.createTransfer).not.toHaveBeenCalled();
    expect(mocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
    expect(context.json).toHaveBeenCalledWith(
      { ok: true, transactionRecordId: null },
      201,
    );
    expect(context.findAppliedRecordId).not.toHaveBeenCalled();
  });

  it("带 Idempotency-Key 且已记过时不再记账，返回原记录", async () => {
    const service = createService();
    const idempotencyKey = "00000000-0000-4000-8000-00000000aaaa";
    const context = createContext(
      { header: { "idempotency-key": idempotencyKey }, json: normalInput },
      service,
      vi.fn().mockResolvedValue(transactionRecordId),
    );

    await createTransactionHandler(
      context as unknown as Parameters<typeof createTransactionHandler>[0],
    );

    expect(context.findAppliedRecordId).toHaveBeenCalledWith(idempotencyKey);
    expect(service.createNormal).not.toHaveBeenCalled();
    expect(mocks.revalidateTransactionMutation).not.toHaveBeenCalled();
    expect(context.json).toHaveBeenCalledWith(
      { ok: true, transactionRecordId },
      200,
    );
  });

  it("带 Idempotency-Key 首次记账时返回新记录 ID", async () => {
    const service = createService();
    vi.mocked(service.createNormal).mockResolvedValue(transactionRecordId);
    const context = createContext(
      {
        header: { "idempotency-key": "00000000-0000-4000-8000-00000000aaaa" },
        json: normalInput,
      },
      service,
    );

    await createTransactionHandler(
      context as unknown as Parameters<typeof createTransactionHandler>[0],
    );

    expect(service.createNormal).toHaveBeenCalledOnce();
    expect(context.json).toHaveBeenCalledWith(
      { ok: true, transactionRecordId },
      201,
    );
  });

  it("同一个 Key 并发请求被数据库拒绝时，返回先写入的记录", async () => {
    const service = createService();
    vi.mocked(service.createNormal).mockRejectedValue(new Error("conflict"));
    const findAppliedRecordId = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(transactionRecordId);
    const context = createContext(
      {
        header: { "idempotency-key": "00000000-0000-4000-8000-00000000aaaa" },
        json: normalInput,
      },
      service,
      findAppliedRecordId,
    );

    await createTransactionHandler(
      context as unknown as Parameters<typeof createTransactionHandler>[0],
    );

    expect(context.json).toHaveBeenCalledWith(
      { ok: true, transactionRecordId },
      200,
    );
  });

  it("记账失败且这个 Key 没有记过时照常报错", async () => {
    const service = createService();
    const failure = new Error("failed");
    vi.mocked(service.createNormal).mockRejectedValue(failure);
    const context = createContext(
      {
        header: { "idempotency-key": "00000000-0000-4000-8000-00000000aaaa" },
        json: normalInput,
      },
      service,
    );

    await expect(
      createTransactionHandler(
        context as unknown as Parameters<typeof createTransactionHandler>[0],
      ),
    ).rejects.toBe(failure);
  });

  it("创建转账时只向 createTransfer 传递转账字段", async () => {
    const service = createService();
    const context = createContext({ json: transferInput }, service);

    await createTransactionHandler(
      context as unknown as Parameters<typeof createTransactionHandler>[0],
    );

    expect(service.createTransfer).toHaveBeenCalledWith({
      accountId,
      ledgerId,
      note: "转入储蓄",
      transactionAt: "2026-07-20T01:00:00.000Z",
      transferAmount: 3000,
      transferTargetAccountId: targetAccountId,
      transferTargetAmount: null,
    });
    expect(service.createNormal).not.toHaveBeenCalled();
    expect(mocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
  });

  it("更新普通交易时通过关联编辑 Service 保存", async () => {
    const service = createService();
    const context = createContext(
      {
        json: {
          ...normalInput,
          expectedUpdatedAtByItemId: {},
        },
        param: { transactionRecordId },
      },
      service,
    );

    await updateTransactionHandler(
      context as unknown as Parameters<typeof updateTransactionHandler>[0],
    );

    expect(context.getAccessibleLedger).toHaveBeenCalledWith({
      ledgerId,
      userId,
    });
    expect(
      context.linkedTransactionEditService.updateNormal,
    ).toHaveBeenCalledWith(currentLedger, {
      expectedUpdatedAtByItemId: {},
      items: normalInput.items,
      ledgerId: normalInput.ledgerId,
      merchantId: normalInput.merchantId,
      note: normalInput.note,
      payments: [{ accountId, amount: null }],
      transactionAt: normalInput.transactionAt,
      transactionRecordId,
      type: normalInput.type,
    });
    expect(service.updateNormal).not.toHaveBeenCalled();
    expect(service.updateTransfer).not.toHaveBeenCalled();
    expect(mocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
    expect(context.json).toHaveBeenCalledWith({ ok: true }, 200);
  });

  it("更新转账时只向 updateTransfer 传递转账字段和记录 ID", async () => {
    const service = createService();
    const context = createContext(
      {
        json: transferInput,
        param: { transactionRecordId },
      },
      service,
    );

    await updateTransactionHandler(
      context as unknown as Parameters<typeof updateTransactionHandler>[0],
    );

    expect(service.updateTransfer).toHaveBeenCalledWith({
      accountId,
      ledgerId,
      note: "转入储蓄",
      transactionAt: "2026-07-20T01:00:00.000Z",
      transactionRecordId,
      transferAmount: 3000,
      transferTargetAccountId: targetAccountId,
      transferTargetAmount: null,
    });
    expect(service.updateNormal).not.toHaveBeenCalled();
    expect(context.getAccessibleLedger).not.toHaveBeenCalled();
    expect(mocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
  });

  it("作废交易时通过关联编辑 Service 校验并删除", async () => {
    const service = createService();
    const context = createContext(
      {
        param: { transactionRecordId },
        query: { ledgerId },
      },
      service,
    );

    await voidTransactionHandler(
      context as unknown as Parameters<typeof voidTransactionHandler>[0],
    );

    expect(context.linkedTransactionEditService.void).toHaveBeenCalledWith(
      currentLedger,
      { ledgerId, transactionRecordId },
    );
    expect(service.void).not.toHaveBeenCalled();
    expect(mocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
  });
});
