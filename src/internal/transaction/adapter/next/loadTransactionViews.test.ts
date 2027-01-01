// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "internal/shared/errors/appError";
import {
  loadEditTransactionView,
  loadMerchantRepeatView,
  loadNewTransactionView,
  loadRefundPickerPage,
  loadReimbursementPickerPage,
  loadStep4TransactionGroupView,
  loadTransactionCopyDraft,
  loadTransactionSearchGroupItems,
  loadTransactionSearchGroupPage,
  loadTransactionSearchView,
} from "internal/transaction/adapter/next/loadTransactionViews";
const mocks = vi.hoisted(() => ({
  createRequestContainer: vi.fn(),
  createServerRequestDependencies: vi.fn(),
  getCurrentLedgerOrRedirect: vi.fn(),
  getEditEntryView: vi.fn(),
  getFrequentMerchants: vi.fn(),
  getMerchantRepeatPatterns: vi.fn(),
  listActiveOptionsWithTags: vi.fn(),
  getLinkCandidatePage: vi.fn(),
  getGroupItems: vi.fn(),
  getGroupPage: vi.fn(),
  getGroupView: vi.fn(),
  getNewView: vi.fn(),
  getOffsetEntry: vi.fn(),
  logError: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  getSearchGroupItems: vi.fn(),
  getSearchGroupPage: vi.fn(),
  getSearchView: vi.fn(),
}));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  getCurrentLedgerOrRedirect: mocks.getCurrentLedgerOrRedirect,
}));
vi.mock("internal/container", () => ({
  createRequestContainer: mocks.createRequestContainer,
}));
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createServerRequestDependencies,
}));
describe("Transaction SSR adapter", () => {
  const currentLedger = {
    baseCurrency: "JPY",
    currentUserId: "00000000-0000-4000-8000-000000000031",
    currentUserRole: "member" as const,
    id: "00000000-0000-4000-8000-000000000032",
    name: "家庭账本",
  };
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentLedgerOrRedirect.mockResolvedValue(currentLedger);
    mocks.createServerRequestDependencies.mockResolvedValue({
      auth: { isAuthenticated: true, userId: currentLedger.currentUserId },
      logger: { error: mocks.logError },
    });
    mocks.getFrequentMerchants.mockResolvedValue([]);
    mocks.createRequestContainer.mockReturnValue({
      merchant: {
        service: {
          listActiveOptionsWithTags: mocks.listActiveOptionsWithTags,
        },
      },
      transaction: {
        merchantEntryQueryService: {
          getFrequentMerchants: mocks.getFrequentMerchants,
          getMerchantRepeatPatterns: mocks.getMerchantRepeatPatterns,
          getOffsetEntry: mocks.getOffsetEntry,
        },
        service: {
          getLinkCandidatePage: mocks.getLinkCandidatePage,
          getGroupItems: mocks.getGroupItems,
          getGroupPage: mocks.getGroupPage,
          getGroupView: mocks.getGroupView,
          getNewView: mocks.getNewView,
          getSearchGroupItems: mocks.getSearchGroupItems,
          getSearchGroupPage: mocks.getSearchGroupPage,
          getSearchView: mocks.getSearchView,
        },
      },
    });
  });
  it("来源预填与新增选项并行读取，非法 URL 不触发来源查询", async () => {
    mocks.getNewView.mockResolvedValue({ canWriteTransactions: true });
    mocks.getOffsetEntry.mockResolvedValue(null);
    const recordId = "00000000-0000-4000-8000-000000000945";
    expect(
      await loadNewTransactionView({ refundFrom: recordId }),
    ).toMatchObject({ offsetEntry: null });
    expect(mocks.getOffsetEntry).toHaveBeenCalledWith({
      ledgerId: currentLedger.id,
      recordId,
      kind: "refund",
    });
    mocks.getOffsetEntry.mockClear();
    await loadNewTransactionView({ refundFrom: "bad" });
    expect(mocks.getOffsetEntry).not.toHaveBeenCalled();
  });
  describe("再记一笔（#1542）", () => {
    const merchantId = "00000000-0000-4000-8000-000000001001";
    const merchant = { id: merchantId, name: "Amazon" };
    beforeEach(() => {
      mocks.listActiveOptionsWithTags.mockResolvedValue({
        merchants: [merchant],
        tags: [],
      });
      mocks.getMerchantRepeatPatterns.mockResolvedValue({
        patterns: [{ key: "p" }],
        period: "1y",
      });
    });
    it("选了商家时按网址的范围读取订单种类", async () => {
      expect(await loadMerchantRepeatView(merchantId, "1y")).toEqual({
        frequentMerchants: [],
        merchant,
        merchants: [merchant],
        merchantTags: [],
        patterns: [{ key: "p" }],
        period: "1y",
      });
      expect(mocks.getMerchantRepeatPatterns).toHaveBeenCalledWith({
        ledgerId: currentLedger.id,
        merchantId,
        period: "1y",
      });
    });
    it("没选商家或网址不对时不读取订单种类，范围按默认", async () => {
      await expect(
        loadMerchantRepeatView(undefined, "bad"),
      ).resolves.toMatchObject({ merchant: null, patterns: [], period: "3m" });
      await loadMerchantRepeatView("bad");
      expect(mocks.getMerchantRepeatPatterns).not.toHaveBeenCalled();
    });
    it("商家不在当前账本时按没选商家处理，其他错误照常抛出", async () => {
      mocks.getMerchantRepeatPatterns.mockRejectedValueOnce(
        new NotFoundError("merchant_invalid", "商家指定不正确。"),
      );
      await expect(loadMerchantRepeatView(merchantId)).resolves.toMatchObject({
        merchant: null,
        patterns: [],
      });
      mocks.getMerchantRepeatPatterns.mockRejectedValueOnce(new Error("boom"));
      await expect(loadMerchantRepeatView(merchantId)).rejects.toThrow("boom");
    });
  });
  it("SSR 分组读取直接调用 Service", async () => {
    mocks.getGroupView.mockResolvedValue({ groups: [] });
    await loadStep4TransactionGroupView("month");
    expect(mocks.getGroupView).toHaveBeenCalledWith(currentLedger, "month", {
      recordType: "all",
    });
  });
  it("当前账本已确认的成员身份交给 Container，各模块不再重复查权限", async () => {
    mocks.getGroupView.mockResolvedValue({ groups: [] });
    await loadStep4TransactionGroupView("month");
    expect(mocks.createRequestContainer).toHaveBeenCalledWith(
      expect.anything(),
      {
        verifiedLedgerMember: {
          ledgerId: currentLedger.id,
          role: "member",
          userId: currentLedger.currentUserId,
        },
      },
    );
  });
  it("关联候选首屏和后续页直接调用扁平分页 Service", async () => {
    const page = { items: [], nextOffset: null };
    mocks.getLinkCandidatePage.mockResolvedValue(page);
    const merchantId = "00000000-0000-4000-8000-000000001001";
    await expect(
      loadRefundPickerPage({ merchantId, currency: "JPY", offset: 0 }),
    ).resolves.toEqual(page);
    await loadRefundPickerPage({ query: "7930", currency: "JPY", offset: 20 });
    await loadReimbursementPickerPage({
      merchantId,
      currency: "JPY",
      offset: 20,
    });
    expect(mocks.getLinkCandidatePage).toHaveBeenNthCalledWith(
      1,
      currentLedger,
      "refund",
      { merchantId, currency: "JPY", offset: 0 },
    );
    expect(mocks.getLinkCandidatePage).toHaveBeenNthCalledWith(
      2,
      currentLedger,
      "refund",
      { query: "7930", currency: "JPY", offset: 20, merchantId: undefined },
    );
    expect(mocks.getLinkCandidatePage).toHaveBeenNthCalledWith(
      3,
      currentLedger,
      "reimbursement",
      { merchantId, currency: "JPY", offset: 20 },
    );
    expect(mocks.getGroupView).not.toHaveBeenCalled();
    expect(mocks.getGroupItems).not.toHaveBeenCalled();
  });

  it("普通搜索仍直接调用 Service，新建页面不预读关联候选", async () => {
    await loadTransactionSearchView("7930");
    await loadTransactionSearchGroupPage("7930", 20);
    await loadTransactionSearchGroupItems("7930", "2026-08", 20);
    expect(mocks.getSearchView).toHaveBeenCalledWith(currentLedger, "7930");
    expect(mocks.getSearchGroupPage).toHaveBeenCalledWith(
      currentLedger,
      "7930",
      20,
    );
    expect(mocks.getSearchGroupItems).toHaveBeenCalledWith(
      currentLedger,
      "7930",
      "2026-08",
      20,
    );
    mocks.getNewView.mockResolvedValue({ form: "new" });
    await loadNewTransactionView();
    expect(mocks.getLinkCandidatePage).not.toHaveBeenCalled();
  });

  it("新建视图与页面数据并行加载常用商家", async () => {
    const frequentMerchants = [{ merchantId: "seven", recordCount: 3 }];
    mocks.getNewView.mockResolvedValue({ form: "new" });
    mocks.getFrequentMerchants.mockResolvedValue(frequentMerchants);

    await expect(loadNewTransactionView()).resolves.toMatchObject({
      form: "new",
      frequentMerchants,
    });
    expect(mocks.getFrequentMerchants).toHaveBeenCalledWith({
      ledgerId: currentLedger.id,
    });
  });

  it("常用商家获取失败时按空列表处理并记录错误日志", async () => {
    mocks.getNewView.mockResolvedValue({ form: "new" });
    mocks.getFrequentMerchants.mockRejectedValue(
      new TypeError("raw database message"),
    );

    await expect(loadNewTransactionView()).resolves.toMatchObject({
      form: "new",
      frequentMerchants: [],
    });
    expect(mocks.logError).toHaveBeenCalledWith(
      "[transaction] failed to load frequent merchants",
      { errorName: "TypeError" },
    );
  });
});
describe("Transaction 编辑 SSR 边界", () => {
  const transactionRecordId = "00000000-0000-4000-8000-000000009999";
  const currentLedger = {
    baseCurrency: "JPY",
    currentUserId: "00000000-0000-4000-8000-000000000031",
    currentUserRole: "member" as const,
    id: "00000000-0000-4000-8000-000000000032",
    name: "家庭账本",
  };
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentLedgerOrRedirect.mockResolvedValue(currentLedger);
    mocks.createServerRequestDependencies.mockResolvedValue({
      auth: { isAuthenticated: true, userId: currentLedger.currentUserId },
      logger: { error: mocks.logError },
    });
    mocks.getFrequentMerchants.mockResolvedValue([]);
    mocks.createRequestContainer.mockReturnValue({
      transaction: {
        merchantEntryQueryService: {
          getFrequentMerchants: mocks.getFrequentMerchants,
          getOffsetEntry: mocks.getOffsetEntry,
        },
        service: {
          getEditEntryView: mocks.getEditEntryView,
          getGroupView: mocks.getGroupView,
        },
      },
    });
  });
  it("交易 ID 不是 UUID 时直接 notFound", async () => {
    await expect(loadEditTransactionView("invalid-id")).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(mocks.notFound).toHaveBeenCalledOnce();
    expect(mocks.getCurrentLedgerOrRedirect).not.toHaveBeenCalled();
    expect(mocks.createServerRequestDependencies).not.toHaveBeenCalled();
  });
  describe("复制记录（#1387）", () => {
    it("读出原记录转成记一笔的内容", async () => {
      mocks.getEditEntryView.mockResolvedValue({
        initialValues: {
          items: [{ amount: "500", categoryId: "c-1", specialStatus: null }],
          merchantId: "m-1",
          note: "午饭",
          payments: [{ accountId: "a-1", amount: null }],
          transactionAt: "2026-12-20T12:00:00+09:00",
          transactionRecordId,
          type: "expense",
        },
      });

      await expect(
        loadTransactionCopyDraft(transactionRecordId),
      ).resolves.toEqual({
        kind: "normal",
        values: expect.objectContaining({
          merchantId: "m-1",
          transactionAt: "",
        }),
      });
      expect(mocks.getEditEntryView).toHaveBeenCalledWith(
        currentLedger,
        transactionRecordId,
      );
    });

    it("没有参数、非法标识或找不到记录时按普通新增处理", async () => {
      await expect(loadTransactionCopyDraft()).resolves.toBeNull();
      await expect(loadTransactionCopyDraft("invalid-id")).resolves.toBeNull();
      expect(mocks.getEditEntryView).not.toHaveBeenCalled();

      mocks.getEditEntryView.mockResolvedValue(null);
      await expect(
        loadTransactionCopyDraft(transactionRecordId),
      ).resolves.toBeNull();
      expect(mocks.notFound).not.toHaveBeenCalled();
    });
  });

  it("Service 查不到当前账本内交易时 notFound", async () => {
    mocks.getEditEntryView.mockResolvedValue(null);
    await expect(loadEditTransactionView(transactionRecordId)).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(mocks.getEditEntryView).toHaveBeenCalledWith(
      currentLedger,
      transactionRecordId,
    );
    expect(mocks.getGroupView).not.toHaveBeenCalled();
    expect(mocks.notFound).toHaveBeenCalledOnce();
  });

  it("启用特殊状态时编辑视图不预读退款与报销候选", async () => {
    const enabledLedger = {
      ...currentLedger,
      transactionItemSpecialStatusEnabled: true,
    };
    mocks.getCurrentLedgerOrRedirect.mockResolvedValue(enabledLedger);
    mocks.getEditEntryView.mockResolvedValue({ form: "edit" });

    await expect(loadEditTransactionView(transactionRecordId)).resolves.toEqual(
      { form: "edit", frequentMerchants: [] },
    );
    expect(mocks.getEditEntryView).toHaveBeenCalledWith(
      enabledLedger,
      transactionRecordId,
    );
    expect(mocks.getGroupView).not.toHaveBeenCalled();
  });

  it("编辑视图带常用商家，供小票换商家使用（#962）", async () => {
    const frequentMerchants = [{ merchantId: "seven", recordCount: 3 }];
    mocks.getEditEntryView.mockResolvedValue({ form: "edit" });
    mocks.getFrequentMerchants.mockResolvedValue(frequentMerchants);

    await expect(loadEditTransactionView(transactionRecordId)).resolves.toEqual(
      {
        form: "edit",
        frequentMerchants,
      },
    );
    expect(mocks.getFrequentMerchants).toHaveBeenCalledWith({
      ledgerId: currentLedger.id,
    });
  });
});
