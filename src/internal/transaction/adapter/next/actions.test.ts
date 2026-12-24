// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveAndLeaveField } from "config/unsavedChanges";
import { getTransactionActionModuleMocks } from "internal/transaction/adapter/next/actions.testUtils";
import {
  createTransaction,
  saveEditTransaction,
  updateBalanceAdjustmentTransaction,
  voidTransaction,
  voidTransactions,
} from "internal/transaction/adapter/next/actions";
import {
  AuthorizationError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  balanceAdjustmentErrorMessages,
  transactionAccessErrorMessages,
  transactionActionErrorMessages,
  transactionErrorCodes,
  transactionLinkedEditErrorMessages,
} from "internal/transaction/errors";

const transactionActionModuleMocks = getTransactionActionModuleMocks();

const mocks = vi.hoisted(() => ({
  canModify: vi.fn(),
  createNormal: vi.fn(),
  createTransfer: vi.fn(),
  getEditView: vi.fn(),
  linkedGetEditSnapshot: vi.fn(),
  linkedUpdateEdit: vi.fn(),
  updateNormal: vi.fn(),
  updateBalanceAdjustment: vi.fn(),
  updateTransfer: vi.fn(),
  void: vi.fn(),
}));
describe("Transaction Actions", () => {
  const ledgerId = "00000000-0000-4000-8000-000000000032";
  function createFormData(amount = "1200") {
    const formData = new FormData();
    formData.set("ledgerId", "00000000-0000-4000-8000-000000000099");
    formData.set("type", "expense");
    formData.set("transactionAt", "2026-06-04T10:30:05");
    formData.set("timeZoneOffsetMinutes", "-540");
    formData.set("accountId", "00000000-0000-4000-8000-000000000045");
    formData.append("itemCategoryId", "00000000-0000-4000-8000-000000005072");
    formData.append("itemAmount", amount);
    formData.set("merchantId", "00000000-0000-4000-8000-000000001001");
    return formData;
  }
  beforeEach(() => {
    vi.clearAllMocks();
    transactionActionModuleMocks.requireCurrentUserAndLedger.mockResolvedValue({
      currentLedger: {
        baseCurrency: "JPY",
        currentUserRole: "owner",
        id: ledgerId,
        name: "家庭账本",
      },
      userId: "00000000-0000-4000-8000-000000000031",
    });
    transactionActionModuleMocks.createServerRequestDependencies.mockResolvedValue(
      {},
    );
    transactionActionModuleMocks.createRequestContainer.mockReturnValue({
      transaction: { service: { createNormal: mocks.createNormal } },
    });
  });
  it("校验失败在当前页面返回错误状态", async () => {
    const state = await createTransaction({}, createFormData("-1"));
    expect(state.error).toBeTruthy();
    expect(mocks.createNormal).not.toHaveBeenCalled();
    expect(transactionActionModuleMocks.redirect).not.toHaveBeenCalled();
  });
  it("忽略客户端伪造账本并在成功后刷新缓存", async () => {
    await expect(createTransaction({}, createFormData())).rejects.toThrow(
      "NEXT_REDIRECT:/transactions?month=2026-06&result=created",
    );
    expect(mocks.createNormal).toHaveBeenCalledWith(
      expect.objectContaining({ ledgerId }),
    );
    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).toHaveBeenCalledOnce();
  });
  it("新增记账保存并退出时刷新缓存并返回成功，由守卫导航", async () => {
    const formData = createFormData();
    formData.set(saveAndLeaveField, "true");
    expect(await createTransaction({}, formData)).toMatchObject({
      success: "保存成功",
    });
    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).toHaveBeenCalledOnce();
    expect(transactionActionModuleMocks.redirect).not.toHaveBeenCalled();
  });
});
describe("Transaction Action 写入流程", () => {
  const ledgerId = "00000000-0000-4000-8000-000000000032";
  const transactionRecordId = "00000000-0000-4000-8000-000000009999";
  const accountId = "00000000-0000-4000-8000-000000000045";
  const targetAccountId = "00000000-0000-4000-8000-000000000046";
  const categoryId = "00000000-0000-4000-8000-000000005072";
  const merchantId = "00000000-0000-4000-8000-000000001001";
  function createNormalFormData({
    sourceType,
    type = "expense",
  }: {
    sourceType?: string;
    type?: string;
  } = {}) {
    const formData = new FormData();
    if (sourceType) formData.set("sourceType", sourceType);
    formData.set("type", type);
    formData.set("transactionRecordId", transactionRecordId);
    formData.set("transactionAt", "2026-06-04T10:30:05");
    formData.set("timeZoneOffsetMinutes", "-540");
    formData.set("accountId", accountId);
    formData.append("itemCategoryId", categoryId);
    formData.append("itemAmount", "1200");
    formData.set("merchantId", merchantId);
    formData.set("note", "编辑备注");
    return formData;
  }
  function createTransferFormData(sourceType?: string) {
    const formData = new FormData();
    if (sourceType) formData.set("sourceType", sourceType);
    formData.set("type", "transfer");
    formData.set("transactionRecordId", transactionRecordId);
    formData.set("transactionAt", "2026-06-04T10:30:05");
    formData.set("timeZoneOffsetMinutes", "-540");
    formData.set("accountId", accountId);
    formData.set("transferTargetAccountId", targetAccountId);
    formData.set("transferAmount", "5000");
    formData.set("note", "转账备注");
    return formData;
  }
  function createVoidFormData() {
    const formData = new FormData();
    formData.set("transactionRecordId", transactionRecordId);
    return formData;
  }
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.canModify.mockResolvedValue(true);
    mocks.getEditView.mockResolvedValue(null);
    transactionActionModuleMocks.requireCurrentUserAndLedger.mockResolvedValue({
      currentLedger: {
        baseCurrency: "JPY",
        currentUserRole: "owner",
        id: ledgerId,
        name: "家庭账本",
      },
      userId: "00000000-0000-4000-8000-000000000031",
    });
    transactionActionModuleMocks.createServerRequestDependencies.mockResolvedValue(
      {},
    );
    transactionActionModuleMocks.createRequestContainer.mockReturnValue({
      transaction: {
        linkedTransactionEditService: {
          updateNormal: mocks.updateNormal,
          void: mocks.void,
        },
        linkedTransactionItemService: {
          getEditSnapshot: mocks.linkedGetEditSnapshot,
          updateEdit: mocks.linkedUpdateEdit,
        },
        service: {
          canModify: mocks.canModify,
          createNormal: mocks.createNormal,
          createTransfer: mocks.createTransfer,
          getEditView: mocks.getEditView,
          updateBalanceAdjustment: mocks.updateBalanceAdjustment,
          updateNormal: mocks.updateNormal,
          updateTransfer: mocks.updateTransfer,
          void: mocks.void,
        },
      },
    });
  });
  it("创建转账成功后刷新缓存并跳转到发生月份", async () => {
    await expect(
      createTransaction({}, createTransferFormData()),
    ).rejects.toThrow(
      "NEXT_REDIRECT:/transactions?month=2026-06&result=created",
    );
    expect(mocks.createTransfer).toHaveBeenCalledWith({
      accountId,
      ledgerId,
      note: "转账备注",
      transactionAt: "2026-06-04T01:30:05.000Z",
      transferAmount: 5000,
      transferFeeAmount: null,
      transferTargetAccountId: targetAccountId,
      transferTargetAmount: null,
    });
    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).toHaveBeenCalledOnce();
  });
  it("更新普通交易成功后刷新缓存并跳转", async () => {
    const formData = createNormalFormData({ sourceType: "expense" });
    formData.append("itemSpecialStatus", "pendingReimbursement");
    await expect(saveEditTransaction({}, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/transactions?month=2026-06&result=updated",
    );
    expect(mocks.updateNormal).toHaveBeenCalledWith(
      expect.objectContaining({ id: ledgerId }),
      expect.objectContaining({
        ledgerId,
        items: [
          {
            amount: 1200,
            categoryId,
            specialStatus: "pendingReimbursement",
          },
        ],
        payments: [{ accountId, amount: null }],
        transactionRecordId,
        type: "expense",
      }),
    );
    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).toHaveBeenCalledOnce();
  });
  it("编辑记账保存并退出时刷新缓存并返回成功，由守卫导航", async () => {
    const formData = createNormalFormData({ sourceType: "expense" });
    formData.set(saveAndLeaveField, "true");
    expect(await saveEditTransaction({}, formData)).toMatchObject({
      success: "保存成功",
    });
    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).toHaveBeenCalledOnce();
    expect(transactionActionModuleMocks.redirect).not.toHaveBeenCalled();
  });
  function createBalanceAdjustmentFormData() {
    const formData = new FormData();
    formData.set("transactionRecordId", transactionRecordId);
    formData.set("transactionAt", "2026-06-04T10:30:05");
    formData.set("timeZoneOffsetMinutes", "-540");
    return formData;
  }
  // errorKey 是每次失败生成的随机值，不得等于任何业务错误码。
  function expectRandomErrorKey(errorKey: string | undefined) {
    expect(errorKey).toEqual(expect.any(String));
    expect(Object.values(transactionErrorCodes)).not.toContain(errorKey);
  }
  it("Service 返回无需前端分支的应用错误时只返回文案与随机 errorKey", async () => {
    mocks.updateNormal.mockRejectedValueOnce(
      new ValidationError("account_invalid", "账户信息不正确。"),
    );
    const state = await saveEditTransaction(
      {},
      createNormalFormData({ sourceType: "expense" }),
    );

    expect(state).toEqual({
      error: "账户信息不正确。",
      errorKey: expect.any(String),
    });
    expect(state).not.toHaveProperty("errorCode");
    expectRandomErrorKey(state.errorKey);
    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).not.toHaveBeenCalled();
    expect(transactionActionModuleMocks.redirect).not.toHaveBeenCalled();
  });
  it("删除仍被关联的交易时通过 errorCode 返回禁止删除", async () => {
    mocks.void.mockRejectedValueOnce(
      new ValidationError(
        transactionErrorCodes.linkedDeleteForbidden,
        transactionLinkedEditErrorMessages.deleteForbidden,
      ),
    );
    const state = await voidTransaction({}, createVoidFormData());

    expect(state).toEqual({
      error: transactionLinkedEditErrorMessages.deleteForbidden,
      errorCode: transactionErrorCodes.linkedDeleteForbidden,
      errorKey: expect.any(String),
    });
    expectRandomErrorKey(state.errorKey);
    expect(transactionActionModuleMocks.redirect).not.toHaveBeenCalled();
  });
  it("余额调整更新失败时返回业务文案与随机 errorKey，不暴露 errorCode", async () => {
    mocks.updateBalanceAdjustment.mockRejectedValueOnce(
      new ValidationError(
        transactionErrorCodes.balanceAdjustmentAccountArchived,
        balanceAdjustmentErrorMessages.archivedAccount,
      ),
    );
    const state = await updateBalanceAdjustmentTransaction(
      {},
      createBalanceAdjustmentFormData(),
    );

    expect(state).toEqual({
      error: balanceAdjustmentErrorMessages.archivedAccount,
      errorKey: expect.any(String),
    });
    expectRandomErrorKey(state.errorKey);
  });
  it("余额调整更新出现未知异常时返回兜底文案与随机 errorKey", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    mocks.updateBalanceAdjustment.mockRejectedValueOnce(new Error("boom"));
    const state = await updateBalanceAdjustmentTransaction(
      {},
      createBalanceAdjustmentFormData(),
    );

    expect(state).toEqual({
      error: balanceAdjustmentErrorMessages.updateFailed,
      errorKey: expect.any(String),
    });
    expectRandomErrorKey(state.errorKey);
    consoleError.mockRestore();
  });
  it.each([
    ["expense", "transfer"],
    ["income", "transfer"],
    ["transfer", "expense"],
    ["transfer", "income"],
  ])(
    "拒绝从 %s 转为 %s 且不调用任何 service 方法",
    async (sourceType, targetType) => {
      const formData =
        targetType === "transfer"
          ? createTransferFormData(sourceType)
          : createNormalFormData({ sourceType, type: targetType });
      const state = await saveEditTransaction({}, formData);
      expect(state).toEqual({
        error: transactionActionErrorMessages.typeInvalid,
        errorKey: expect.any(String),
      });
      for (const method of Object.values(mocks)) {
        expect(method).not.toHaveBeenCalled();
      }
      expect(
        transactionActionModuleMocks.createRequestContainer,
      ).not.toHaveBeenCalled();
    },
  );
  it("转账保持转账类型时由 saveEditTransaction 调用 updateTransfer", async () => {
    await expect(
      saveEditTransaction({}, createTransferFormData("transfer")),
    ).rejects.toThrow(
      "NEXT_REDIRECT:/transactions?month=2026-06&result=updated",
    );
    expect(mocks.updateTransfer).toHaveBeenCalledWith(
      expect.objectContaining({ ledgerId, transactionRecordId }),
    );
  });
  it("从搜索结果点进来时，保存 / 删除后回到搜索结果（#1373）", async () => {
    const returnTo = "/transactions/search?q=x";
    const editFormData = createNormalFormData({ sourceType: "expense" });
    editFormData.set("returnTo", returnTo);
    await expect(saveEditTransaction({}, editFormData)).rejects.toThrow(
      `NEXT_REDIRECT:${returnTo}`,
    );
    const voidFormData = createVoidFormData();
    voidFormData.set("returnTo", returnTo);
    await expect(voidTransaction({}, voidFormData)).rejects.toThrow(
      `NEXT_REDIRECT:${returnTo}`,
    );
  });
  it("站外来源页不采用，仍回到明细", async () => {
    const formData = createVoidFormData();
    formData.set("returnTo", "https://example.com/");
    await expect(voidTransaction({}, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/transactions?result=deleted",
    );
  });
  it("作废成功后刷新缓存并返回交易列表", async () => {
    await expect(voidTransaction({}, createVoidFormData())).rejects.toThrow(
      "NEXT_REDIRECT:/transactions?result=deleted",
    );
    expect(mocks.void).toHaveBeenCalledWith(
      expect.objectContaining({ id: ledgerId }),
      { ledgerId, transactionRecordId },
    );
    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).toHaveBeenCalledOnce();
  });
  // 只读详情页（#928）没有保存按钮，但直接提交表单时仍由 Service 的权限校验拒绝。
  it.each([
    {
      label: "保存普通记录",
      mock: mocks.updateNormal,
      submit: () =>
        saveEditTransaction(
          {},
          createNormalFormData({ sourceType: "expense" }),
        ),
    },
    {
      label: "保存转账",
      mock: mocks.updateTransfer,
      submit: () => saveEditTransaction({}, createTransferFormData("transfer")),
    },
    {
      label: "删除",
      mock: mocks.void,
      submit: () => voidTransaction({}, createVoidFormData()),
    },
  ])(
    "member 提交他人记录的$label请求时返回权限错误",
    async ({ mock, submit }) => {
      mock.mockRejectedValueOnce(
        new AuthorizationError(
          transactionErrorCodes.permissionDenied,
          transactionAccessErrorMessages.permissionDenied,
        ),
      );

      const state = await submit();

      expect(mock).toHaveBeenCalledOnce();
      expect(state).toMatchObject({
        error: transactionAccessErrorMessages.permissionDenied,
      });
      expect(
        transactionActionModuleMocks.revalidateTransactionMutation,
      ).not.toHaveBeenCalled();
      expect(transactionActionModuleMocks.redirect).not.toHaveBeenCalled();
    },
  );
  it("编辑类型非法时不读取上下文也不调用 Service", async () => {
    const formData = createNormalFormData({
      sourceType: "invalid",
      type: "expense",
    });
    await expect(saveEditTransaction({}, formData)).resolves.toEqual({
      error: transactionActionErrorMessages.typeInvalid,
      errorKey: expect.any(String),
    });
    expect(
      transactionActionModuleMocks.requireCurrentUserAndLedger,
    ).not.toHaveBeenCalled();
    expect(
      transactionActionModuleMocks.createRequestContainer,
    ).not.toHaveBeenCalled();
    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).not.toHaveBeenCalled();
  });
});

describe("批量删除明细 Action（#1327）", () => {
  const ledgerId = "00000000-0000-4000-8000-000000000032";
  const ids = [
    "00000000-0000-4000-8000-000000013271",
    "00000000-0000-4000-8000-000000013272",
  ];
  const voidMany = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    transactionActionModuleMocks.requireCurrentUserAndLedger.mockResolvedValue({
      currentLedger: {
        baseCurrency: "JPY",
        currentUserRole: "owner",
        id: ledgerId,
        name: "家庭账本",
      },
      userId: "00000000-0000-4000-8000-000000000031",
    });
    transactionActionModuleMocks.createServerRequestDependencies.mockResolvedValue(
      {},
    );
    transactionActionModuleMocks.createRequestContainer.mockReturnValue({
      transaction: { service: { voidMany } },
    });
  });

  it("用当前账本删除所选记录（去掉重复），有删掉的记录时刷新缓存", async () => {
    const summary = {
      deletedCount: 2,
      skipped: { accountArchived: 0, forbidden: 0, linked: 0, notFound: 0 },
    };
    voidMany.mockResolvedValue(summary);

    const state = await voidTransactions([...ids, ids[0]]);

    expect(voidMany).toHaveBeenCalledWith({
      ledgerId,
      transactionRecordIds: ids,
    });
    expect(state.summary).toEqual(summary);
    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).toHaveBeenCalled();
  });

  it("一笔都没删掉时不刷新缓存", async () => {
    voidMany.mockResolvedValue({
      deletedCount: 0,
      skipped: { accountArchived: 0, forbidden: 0, linked: 2, notFound: 0 },
    });

    await voidTransactions(ids);

    expect(
      transactionActionModuleMocks.revalidateTransactionMutation,
    ).not.toHaveBeenCalled();
  });

  it("id 不正确或一笔都没有时不读取上下文", async () => {
    await expect(voidTransactions([])).resolves.toMatchObject({
      error: "删除对象不正确。",
    });
    await expect(voidTransactions(["not-a-uuid"])).resolves.toMatchObject({
      error: "删除对象不正确。",
    });
    expect(
      transactionActionModuleMocks.requireCurrentUserAndLedger,
    ).not.toHaveBeenCalled();
  });

  it("Service 失败时返回错误文案", async () => {
    voidMany.mockRejectedValue(
      new AuthorizationError(
        transactionErrorCodes.permissionDenied,
        transactionAccessErrorMessages.permissionDenied,
      ),
    );

    await expect(voidTransactions(ids)).resolves.toMatchObject({
      error: transactionAccessErrorMessages.permissionDenied,
    });
  });
});
