// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getTransactionActionModuleMocks } from "internal/transaction/adapter/next/actions.testUtils";
import {
  handleQueuedTransactionRequest,
  submitQueuedTransactionOperation,
} from "internal/transaction/adapter/next/queuedTransactionRoute";
import {
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import { queuedTransactionErrorMessages } from "internal/transaction/errors";

const moduleMocks = getTransactionActionModuleMocks();
const mocks = vi.hoisted(() => ({
  createNormal: vi.fn(),
  createRequestDependencies: vi.fn(),
  findAppliedRecordId: vi.fn(),
  void: vi.fn(),
}));

vi.mock("internal/shared/context/requestDependencies", () => ({
  createRequestDependencies: mocks.createRequestDependencies,
}));

const ledgerId = "00000000-0000-4000-8000-000000000032";
const requestId = "12700000-0000-4000-8000-000000000001";
const recordId = "00000000-0000-4000-8000-000000009001";

function createFields(amount = "1200"): [string, string][] {
  return [
    ["type", "expense"],
    ["transactionAt", "2026-06-04T10:30:05"],
    ["timeZoneOffsetMinutes", "-540"],
    ["accountId", "00000000-0000-4000-8000-000000000045"],
    ["itemCategoryId", "00000000-0000-4000-8000-000000005072"],
    ["itemAmount", amount],
    ["merchantId", "00000000-0000-4000-8000-000000001001"],
  ];
}

function submit(overrides: Record<string, unknown> = {}) {
  return submitQueuedTransactionOperation({
    fields: createFields(),
    ledgerId,
    operation: "create",
    requestId,
    ...overrides,
  });
}

describe("submitQueuedTransactionOperation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    moduleMocks.requireCurrentUserAndLedger.mockResolvedValue({
      currentLedger: { baseCurrency: "JPY", id: ledgerId, name: "家庭账本" },
      userId: "00000000-0000-4000-8000-000000000031",
    });
    mocks.createRequestDependencies.mockResolvedValue({ requestId: "req" });
    moduleMocks.createRequestContainer.mockReturnValue({
      transaction: {
        clientRequestService: {
          findAppliedRecordId: mocks.findAppliedRecordId,
        },
        linkedTransactionEditService: { void: mocks.void },
        service: { createNormal: mocks.createNormal },
      },
    });
    mocks.findAppliedRecordId.mockResolvedValue(null);
    mocks.createNormal.mockResolvedValue(recordId);
  });

  it("带着请求 ID 写入并返回新记录，不跳转", async () => {
    await expect(submit()).resolves.toEqual({
      status: "applied",
      transactionRecordId: recordId,
    });
    expect(mocks.createRequestDependencies).toHaveBeenCalledWith({
      clientRequestId: requestId,
    });
    expect(mocks.createNormal).toHaveBeenCalledWith(
      expect.objectContaining({ ledgerId, type: "expense" }),
    );
    expect(moduleMocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
    expect(moduleMocks.redirect).not.toHaveBeenCalled();
  });

  it("重发前已经写入过时不再写入，直接算成功", async () => {
    mocks.findAppliedRecordId.mockResolvedValueOnce(recordId);

    await expect(submit()).resolves.toEqual({
      status: "applied",
      transactionRecordId: recordId,
    });
    expect(mocks.createNormal).not.toHaveBeenCalled();
    expect(moduleMocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
  });

  it("写入失败但同一请求已被并发写入时算成功", async () => {
    mocks.createNormal.mockRejectedValueOnce(
      new RepositoryError("create_failed", "交易新增失败，请稍后重试。"),
    );
    mocks.findAppliedRecordId
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(recordId);

    await expect(submit()).resolves.toEqual({
      status: "applied",
      transactionRecordId: recordId,
    });
  });

  it("数据库等临时问题返回稍后重试", async () => {
    mocks.createNormal.mockRejectedValueOnce(
      new RepositoryError("create_failed", "交易新增失败，请稍后重试。"),
    );

    await expect(submit()).resolves.toEqual({
      error: "交易新增失败，请稍后重试。",
      status: "retry",
    });
    expect(moduleMocks.revalidateTransactionMutation).not.toHaveBeenCalled();
  });

  it("服务器拒绝的保存返回原因，需要用户处理", async () => {
    mocks.createNormal.mockRejectedValueOnce(
      new ValidationError("account_archived", "付款账户已归档。"),
    );

    await expect(submit()).resolves.toEqual({
      error: "付款账户已归档。",
      status: "rejected",
    });
  });

  it("表单校验不通过时直接拒绝", async () => {
    await expect(submit({ fields: createFields("-1") })).resolves.toMatchObject(
      { status: "rejected" },
    );
    expect(mocks.createNormal).not.toHaveBeenCalled();
  });

  it("确认上传结果失败时稍后重试", async () => {
    mocks.findAppliedRecordId.mockRejectedValueOnce(
      new RepositoryError("lookup_failed", "失败"),
    );

    await expect(submit()).resolves.toEqual({
      error: queuedTransactionErrorMessages.lookupFailed,
      status: "retry",
    });
    expect(mocks.createNormal).not.toHaveBeenCalled();
  });

  it("账本已切换时不写入其他账本", async () => {
    await expect(
      submit({ ledgerId: "00000000-0000-4000-8000-000000000099" }),
    ).resolves.toEqual({
      error: queuedTransactionErrorMessages.ledgerChanged,
      status: "rejected",
    });
    expect(mocks.createRequestDependencies).not.toHaveBeenCalled();
  });

  it.each([
    { requestId: "not-a-uuid" },
    { operation: "deleteLedger" },
    { fields: [["type"]] },
  ])("上传内容格式不对时拒绝：%o", async (overrides) => {
    await expect(submit(overrides)).resolves.toEqual({
      error: queuedTransactionErrorMessages.inputInvalid,
      status: "rejected",
    });
    expect(moduleMocks.requireCurrentUserAndLedger).not.toHaveBeenCalled();
  });

  it("删除操作同样带着请求 ID 执行", async () => {
    await expect(
      submit({
        fields: [["transactionRecordId", recordId]],
        operation: "void",
      }),
    ).resolves.toEqual({ status: "applied", transactionRecordId: recordId });
    expect(mocks.void).toHaveBeenCalledWith(
      expect.objectContaining({ id: ledgerId }),
      expect.objectContaining({ ledgerId, transactionRecordId: recordId }),
    );
  });
});

describe("handleQueuedTransactionRequest", () => {
  const url = "https://kuranote.example/api/transactions/queued";

  function createRequest(body: string, origin = "https://kuranote.example") {
    return new Request(url, {
      body,
      headers: { "content-type": "application/json", origin },
      method: "POST",
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    moduleMocks.requireCurrentUserAndLedger.mockResolvedValue({
      currentLedger: { baseCurrency: "JPY", id: ledgerId, name: "家庭账本" },
      userId: "00000000-0000-4000-8000-000000000031",
    });
    mocks.createRequestDependencies.mockResolvedValue({ requestId: "req" });
    moduleMocks.createRequestContainer.mockReturnValue({
      transaction: {
        clientRequestService: {
          findAppliedRecordId: mocks.findAppliedRecordId,
        },
      },
    });
    mocks.findAppliedRecordId.mockResolvedValue(recordId);
  });

  it("同源请求执行后以 JSON 返回结果", async () => {
    const response = await handleQueuedTransactionRequest(
      createRequest(
        JSON.stringify({
          fields: createFields(),
          ledgerId,
          operation: "create",
          requestId,
        }),
      ),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "applied",
      transactionRecordId: recordId,
    });
  });

  it("其他网站发来的请求拒绝（403），不执行", async () => {
    const response = await handleQueuedTransactionRequest(
      createRequest("{}", "https://evil.example"),
    );
    expect(response.status).toBe(403);
    expect(moduleMocks.requireCurrentUserAndLedger).not.toHaveBeenCalled();
  });

  it("请求内容不是 JSON 时返回 400", async () => {
    const response = await handleQueuedTransactionRequest(
      createRequest("not json"),
    );
    expect(response.status).toBe(400);
  });
});
