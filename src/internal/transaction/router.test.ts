// @vitest-environment node

import { recordMetaFixture } from "test/mocks/transactionRecordMeta";
import { OpenAPIHono } from "@hono/zod-openapi";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AppEnv } from "internal/appEnv";
import type { RequestContainer } from "internal/container";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import {
  AuthenticationError,
  NotFoundError,
  RepositoryError,
  AuthorizationError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  errorHandlingMiddleware,
  openApiValidationErrorHook,
} from "internal/shared/http/errorResponse";
import { transactionRouter } from "internal/transaction/router";
import {
  transactionErrorCodes,
  transactionLinkedEditErrorMessages,
} from "internal/transaction/errors";

const mocks = vi.hoisted(() => ({ revalidateTransactionMutation: vi.fn() }));

vi.mock("internal/transaction/adapter/next/revalidate", () => ({
  revalidateTransactionMutation: mocks.revalidateTransactionMutation,
}));

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const accountId = "00000000-0000-4000-8000-000000000045";
const categoryId = "00000000-0000-4000-8000-000000005072";
const merchantId = "00000000-0000-4000-8000-000000001001";
const transactionRecordId = "00000000-0000-4000-8000-000000009999";
const currentLedger = {
  baseCurrency: "JPY",
  currentUserRole: "owner" as const,
  id: ledgerId,
  name: "家庭账本",
};

function createApp(
  overrides: Partial<RequestContainer["transaction"]["service"]> = {},
  auth: RequestDependencies["auth"] = {
    email: "user@example.com",
    isAuthenticated: true,
    userId,
  },
  suggestionOverrides: Partial<
    RequestContainer["transaction"]["merchantEntryQueryService"]
  > = {},
) {
  const merchantEntryQueryService = {
    getFrequentMerchants: vi
      .fn()
      .mockResolvedValue([{ merchantId, recordCount: 3 }]),
    getMerchantSuggestions: vi.fn().mockResolvedValue({
      recommendedAccountIds: [],
      automaticCategoryIds: [],
      quickAmounts: [],
    }),
    getMerchantRepeatPatterns: vi
      .fn()
      .mockResolvedValue({ patterns: [], period: "3m" }),
    ...suggestionOverrides,
  };
  const service = {
    createNormal: vi.fn(),
    ...overrides,
  } as RequestContainer["transaction"]["service"];
  const linkedTransactionEditService = {
    updateNormal: vi.fn(),
    void: vi.fn(),
  } as RequestContainer["transaction"]["linkedTransactionEditService"];
  const getAccessibleLedger = vi.fn().mockResolvedValue(currentLedger);
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: openApiValidationErrorHook,
  });
  app.use("*", async (c, next) => {
    c.set("container", {
      ledger: { currentLedgerService: { getAccessibleLedger } },
      transaction: {
        linkedTransactionEditService,
        service,
        merchantEntryQueryService,
      },
    } as unknown as RequestContainer);
    c.set("requestDependencies", {
      auth,
      logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
      requestId: "request-1",
      supabase: {} as never,
    });
    c.set("requestId", "request-1");
    await next();
  });
  app.onError(errorHandlingMiddleware);
  app.route("/transactions", transactionRouter);
  return {
    app,
    getAccessibleLedger,
    linkedTransactionEditService,
    service,
    merchantEntryQueryService,
  };
}

const body = {
  accountId,
  items: [{ amount: 1200, categoryId }],
  ledgerId,
  merchantId,
  note: null,
  transactionAt: "2026-06-04T01:00:00.000Z",
  type: "expense",
};

describe("transactionRouter", () => {
  beforeEach(() => vi.clearAllMocks());

  it("创建交易后返回 201 并刷新缓存", async () => {
    const { app, service } = createApp();
    const response = await app.request("/transactions", {
      body: JSON.stringify(body),
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      method: "POST",
    });
    expect(response.status).toBe(201);
    expect(service.createNormal).toHaveBeenCalledWith({
      items: body.items,
      ledgerId: body.ledgerId,
      merchantId: body.merchantId,
      note: body.note,
      payments: [{ accountId, amount: null }],
      transactionAt: body.transactionAt,
      type: body.type,
    });
    expect(mocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
  });

  it("拒绝通过通用 HTTP 写入口直接设置已报销", async () => {
    const { app, service } = createApp();
    const response = await app.request("/transactions", {
      body: JSON.stringify({
        ...body,
        items: [{ amount: 1200, categoryId, specialStatus: "reimbursed" }],
      }),
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      method: "POST",
    });

    expect(response.status).toBe(400);
    expect(service.createNormal).not.toHaveBeenCalled();
  });

  it("更新交易后返回 200 并刷新缓存", async () => {
    const { app, getAccessibleLedger, linkedTransactionEditService, service } =
      createApp({ updateNormal: vi.fn() });
    const response = await app.request(`/transactions/${transactionRecordId}`, {
      body: JSON.stringify(body),
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      method: "PATCH",
    });

    expect(response.status).toBe(200);
    expect(getAccessibleLedger).toHaveBeenCalledWith({
      ledgerId,
      userId,
    });
    expect(linkedTransactionEditService.updateNormal).toHaveBeenCalledWith(
      currentLedger,
      {
        expectedUpdatedAtByItemId: {},
        items: body.items,
        ledgerId: body.ledgerId,
        merchantId: body.merchantId,
        note: body.note,
        payments: [{ accountId, amount: null }],
        transactionAt: body.transactionAt,
        transactionRecordId,
        type: body.type,
      },
    );
    expect(service.updateNormal).not.toHaveBeenCalled();
    expect(mocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
  });

  it("修改已报销记录时可以原样回传已报销状态", async () => {
    const { app, linkedTransactionEditService } = createApp();
    const items = [
      {
        amount: 1200,
        categoryId,
        id: "00000000-0000-4000-8000-000000009998",
        manuallySettled: true,
        specialStatus: "reimbursed",
      },
    ];
    const response = await app.request(`/transactions/${transactionRecordId}`, {
      body: JSON.stringify({ ...body, items }),
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      method: "PATCH",
    });

    expect(response.status).toBe(200);
    expect(linkedTransactionEditService.updateNormal).toHaveBeenCalledWith(
      currentLedger,
      expect.objectContaining({ items }),
    );
  });

  it("作废交易后返回 200 并刷新缓存", async () => {
    const { app, linkedTransactionEditService, service } = createApp({
      void: vi.fn(),
    });
    const response = await app.request(
      `/transactions/${transactionRecordId}?ledgerId=${ledgerId}`,
      {
        headers: { origin: "http://localhost" },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(200);
    expect(linkedTransactionEditService.void).toHaveBeenCalledWith(
      currentLedger,
      { ledgerId, transactionRecordId },
    );
    expect(service.void).not.toHaveBeenCalled();
    expect(mocks.revalidateTransactionMutation).toHaveBeenCalledOnce();
  });

  it("关联保护拒绝作废时返回安全的统一 400", async () => {
    const { app, linkedTransactionEditService } = createApp();
    vi.mocked(linkedTransactionEditService.void).mockRejectedValueOnce(
      new ValidationError(
        transactionErrorCodes.linkedDeleteForbidden,
        transactionLinkedEditErrorMessages.deleteForbidden,
      ),
    );

    const response = await app.request(
      `/transactions/${transactionRecordId}?ledgerId=${ledgerId}`,
      {
        headers: { origin: "http://localhost" },
        method: "DELETE",
      },
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: transactionErrorCodes.linkedDeleteForbidden,
        message: transactionLinkedEditErrorMessages.deleteForbidden,
        requestId: "request-1",
        status: 400,
      },
    });
    expect(mocks.revalidateTransactionMutation).not.toHaveBeenCalled();
  });

  it("Service 拒绝权限时返回统一 403", async () => {
    const { app } = createApp({
      createNormal: vi
        .fn()
        .mockRejectedValue(
          new AuthorizationError("permission_denied", "没有权限。"),
        ),
    });
    const response = await app.request("/transactions", {
      body: JSON.stringify(body),
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      method: "POST",
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: { code: "permission_denied", status: 403 },
    });
    expect(mocks.revalidateTransactionMutation).not.toHaveBeenCalled();
  });

  it("跨站写请求在调用 Service 前被拒绝", async () => {
    const { app, service } = createApp();
    const response = await app.request("/transactions", {
      body: JSON.stringify(body),
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
      },
      method: "POST",
    });
    expect(response.status).toBe(403);
    expect(service.createNormal).not.toHaveBeenCalled();
  });
});

describe("商家记账只读接口", () => {
  const query = `ledgerId=${ledgerId}&merchantId=${merchantId}`;
  it("GET 无需 Origin，两个入口返回 200 和查询结果", async () => {
    const { app, merchantEntryQueryService } = createApp();
    const merchants = await app.request(
      `/transactions/frequent-merchants?ledgerId=${ledgerId}`,
    );
    expect(merchants.status).toBe(200);
    expect(await merchants.json()).toEqual([{ merchantId, recordCount: 3 }]);
    const suggestions = await app.request(
      `/transactions/merchant-entry-suggestions?${query}`,
    );
    expect(suggestions.status).toBe(200);
    expect(await suggestions.json()).toEqual({
      recommendedAccountIds: [],
      automaticCategoryIds: [],
      quickAmounts: [],
    });
    expect(
      merchantEntryQueryService.getMerchantSuggestions,
    ).toHaveBeenCalledWith({ ledgerId, merchantId });
    expect(merchantEntryQueryService.getFrequentMerchants).toHaveBeenCalledWith(
      { ledgerId },
    );
  });
  it.each(["frequent-merchants", "merchant-entry-suggestions"])(
    "%s 未登录返回安全 401",
    async (path) => {
      const { app, merchantEntryQueryService } = createApp(
        {},
        { isAuthenticated: false, userId: null, email: null },
      );
      const response = await app.request(`/transactions/${path}?${query}`);
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({
        error: {
          code: "auth_required",
          message: "请先登录。",
          status: 401,
          requestId: "request-1",
        },
      });
      expect(
        merchantEntryQueryService.getFrequentMerchants,
      ).not.toHaveBeenCalled();
      expect(
        merchantEntryQueryService.getMerchantSuggestions,
      ).not.toHaveBeenCalled();
    },
  );
  it.each([
    "frequent-merchants?ledgerId=bad",
    `merchant-entry-suggestions?ledgerId=${ledgerId}&merchantId=bad`,
    `merchant-entry-suggestions?ledgerId=${ledgerId}`,
  ])("%s 非法参数返回安全 400", async (path) => {
    const { app } = createApp();
    const response = await app.request(`/transactions/${path}`);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: "validation_error",
        message: "请求参数无效。",
        status: 400,
        requestId: "request-1",
      },
    });
  });
  it.each([
    [new AuthenticationError("auth_required", "请先登录。"), 401],
    [new ValidationError("validation_failed", "商家记账查询参数不正确。"), 400],
    [new NotFoundError("ledger_invalid", "账本不可访问。"), 404],
    [new NotFoundError("merchant_invalid", "商家指定不正确。"), 404],
    [
      new RepositoryError(
        "transaction_merchant_suggestions_load_failed",
        "商家记账建议加载失败，请稍后重试。",
      ),
      500,
    ],
  ] as const)(
    "查询失败映射 %s 为正确状态且不泄露内部异常",
    async (error, status) => {
      const fail = vi.fn().mockRejectedValue(error);
      const { app } = createApp({}, undefined, {
        getFrequentMerchants: fail,
        getMerchantSuggestions: fail,
      });
      for (const path of ["frequent-merchants", "merchant-entry-suggestions"]) {
        const response = await app.request(`/transactions/${path}?${query}`);
        expect(response.status).toBe(status);
        expect(await response.json()).toEqual({
          error: {
            code: error.code,
            message: error.message,
            status,
            requestId: "request-1",
          },
        });
      }
    },
  );
});

describe("再记一笔接口（#1542）", () => {
  const query = `ledgerId=${ledgerId}&merchantId=${merchantId}`;
  it("GET 返回 200，不传范围时默认近 3 个月", async () => {
    const { app, merchantEntryQueryService } = createApp();
    const response = await app.request(
      `/transactions/merchant-repeat-patterns?${query}`,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ patterns: [], period: "3m" });
    expect(
      merchantEntryQueryService.getMerchantRepeatPatterns,
    ).toHaveBeenCalledWith({ ledgerId, merchantId, period: "3m" });
  });
  it("传入范围时原样交给 Service", async () => {
    const { app, merchantEntryQueryService } = createApp();
    await app.request(
      `/transactions/merchant-repeat-patterns?${query}&period=1y`,
    );
    expect(
      merchantEntryQueryService.getMerchantRepeatPatterns,
    ).toHaveBeenCalledWith({ ledgerId, merchantId, period: "1y" });
  });
  it.each([
    `ledgerId=${ledgerId}&merchantId=bad`,
    `ledgerId=${ledgerId}`,
    `${query}&period=2y`,
  ])("%s 非法参数返回 400", async (search) => {
    const { app, merchantEntryQueryService } = createApp();
    const response = await app.request(
      `/transactions/merchant-repeat-patterns?${search}`,
    );
    expect(response.status).toBe(400);
    expect(
      merchantEntryQueryService.getMerchantRepeatPatterns,
    ).not.toHaveBeenCalled();
  });
});

describe("transactionRouter 明细查询 API", () => {
  beforeEach(() => vi.clearAllMocks());

  const groupPage = { groupBy: "month", groups: [], nextOffset: null };
  const itemPage = { groups: [], nextOffset: null };

  it("分组列表按筛选条件读取，确认账本成员资格", async () => {
    const getGroupPage = vi.fn().mockResolvedValue(groupPage);
    const { app, getAccessibleLedger } = createApp({ getGroupPage });

    const response = await app.request(
      `/transactions/groups?ledgerId=${ledgerId}&groupBy=category&offset=20&recordType=expense&merchantId=${merchantId}&dateFrom=2026-12-01&dateTo=2026-12-31&specialStatuses=pendingReimbursement,reimbursed`,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(groupPage);
    expect(getAccessibleLedger).toHaveBeenCalledWith({ ledgerId, userId });
    expect(getGroupPage).toHaveBeenCalledWith(currentLedger, "category", 20, {
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
      merchantId,
      recordType: "expense",
      specialStatuses: ["pendingReimbursement", "reimbursed"],
    });
  });

  it("分组列表默认按月、全部类型、从头读取", async () => {
    const getGroupPage = vi.fn().mockResolvedValue(groupPage);
    const { app } = createApp({ getGroupPage });

    const response = await app.request(
      `/transactions/groups?ledgerId=${ledgerId}`,
    );

    expect(response.status).toBe(200);
    expect(getGroupPage).toHaveBeenCalledWith(currentLedger, "month", 0, {
      recordType: "all",
    });
  });

  it("筛选值不合法时返回 400 且不读取", async () => {
    const getGroupPage = vi.fn();
    const { app } = createApp({ getGroupPage });

    const response = await app.request(
      `/transactions/groups?ledgerId=${ledgerId}&specialStatuses=unknown`,
    );

    expect(response.status).toBe(400);
    expect(getGroupPage).not.toHaveBeenCalled();
  });

  it("读取某一组的明细", async () => {
    const getGroupItems = vi.fn().mockResolvedValue(itemPage);
    const { app } = createApp({ getGroupItems });

    const response = await app.request(
      `/transactions/groups/2026-12/items?ledgerId=${ledgerId}&offset=10`,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(itemPage);
    expect(getGroupItems).toHaveBeenCalledWith(
      currentLedger,
      "month",
      "2026-12",
      10,
      { recordType: "all" },
    );
  });

  it("搜索明细与搜索结果某月明细", async () => {
    const getSearchGroupPage = vi.fn().mockResolvedValue(groupPage);
    const getSearchGroupItems = vi.fn().mockResolvedValue(itemPage);
    const { app } = createApp({ getSearchGroupItems, getSearchGroupPage });

    const groups = await app.request(
      `/transactions/search/groups?ledgerId=${ledgerId}&q=${encodeURIComponent(" 优衣库 ")}`,
    );
    const items = await app.request(
      `/transactions/search/groups/2026-12/items?ledgerId=${ledgerId}&q=${encodeURIComponent("优衣库")}`,
    );

    expect(groups.status).toBe(200);
    expect(items.status).toBe(200);
    expect(getSearchGroupPage).toHaveBeenCalledWith(currentLedger, "优衣库", 0);
    expect(getSearchGroupItems).toHaveBeenCalledWith(
      currentLedger,
      "优衣库",
      "2026-12",
      0,
    );
  });

  it("消费汇总与排行按对象读取，确认账本成员资格", async () => {
    const summary = { expense: "1200", years: [2026] };
    const ranking = { categories: [], currency: "JPY", merchants: [] };
    const getSpendingSummary = vi.fn().mockResolvedValue(summary);
    const getSpendingRanking = vi.fn().mockResolvedValue(ranking);
    const { app, getAccessibleLedger } = createApp({
      getSpendingRanking,
      getSpendingSummary,
    });

    const summaryResponse = await app.request(
      `/transactions/spending-summary?ledgerId=${ledgerId}&subjectType=parentCategory&subjectId=${categoryId}&year=2025`,
    );
    const rankingResponse = await app.request(
      `/transactions/spending-ranking?ledgerId=${ledgerId}&subjectType=account&subjectId=${accountId}`,
    );

    expect(summaryResponse.status).toBe(200);
    await expect(summaryResponse.json()).resolves.toEqual(summary);
    expect(rankingResponse.status).toBe(200);
    await expect(rankingResponse.json()).resolves.toEqual(ranking);
    expect(getAccessibleLedger).toHaveBeenCalledWith({ ledgerId, userId });
    expect(getSpendingSummary).toHaveBeenCalledWith(
      currentLedger,
      { id: categoryId, kind: "parentCategory" },
      2025,
    );
    expect(getSpendingRanking).toHaveBeenCalledWith(currentLedger, {
      id: accountId,
      kind: "account",
    });
  });

  it.each([
    `spending-summary?ledgerId=${ledgerId}&subjectType=tag&subjectId=${merchantId}`,
    `spending-summary?ledgerId=${ledgerId}&subjectType=merchant&subjectId=bad`,
    `spending-ranking?ledgerId=${ledgerId}&subjectType=account`,
  ])("消费汇总 / 排行参数不合法时返回 400 且不读取：%s", async (path) => {
    const getSpendingSummary = vi.fn();
    const getSpendingRanking = vi.fn();
    const { app } = createApp({ getSpendingRanking, getSpendingSummary });

    const response = await app.request(`/transactions/${path}`);

    expect(response.status).toBe(400);
    expect(getSpendingSummary).not.toHaveBeenCalled();
    expect(getSpendingRanking).not.toHaveBeenCalled();
  });

  it("读取记录详情只返回修改需要的内容", async () => {
    const getEditView = vi.fn().mockResolvedValue({
      accountOptions: [],
      canDelete: true,
      editRestriction: null,
      initialValues: { note: "午饭" },
      recordMeta: recordMetaFixture,
    });
    const { app } = createApp({ getEditView });

    const response = await app.request(
      `/transactions/${transactionRecordId}?ledgerId=${ledgerId}`,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      canDelete: true,
      editRestriction: null,
      initialValues: { note: "午饭" },
      recordMeta: recordMetaFixture,
    });
    expect(getEditView).toHaveBeenCalledWith(
      currentLedger,
      transactionRecordId,
    );
  });

  it("记录不存在时返回 404", async () => {
    const { app } = createApp({ getEditView: vi.fn().mockResolvedValue(null) });

    const response = await app.request(
      `/transactions/${transactionRecordId}?ledgerId=${ledgerId}`,
    );

    expect(response.status).toBe(404);
    const body = await response.json();
    expect(body.error).toMatchObject({
      code: transactionErrorCodes.recordNotFound,
      requestId: "request-1",
      status: 404,
    });
  });

  it("批量删除去重后调用 Service，有删除时刷新缓存", async () => {
    const summary = {
      deletedCount: 1,
      skipped: { accountArchived: 0, forbidden: 0, linked: 1, notFound: 0 },
    };
    const voidMany = vi.fn().mockResolvedValue(summary);
    const { app } = createApp({ voidMany });

    const response = await app.request("/transactions/batch-delete", {
      body: JSON.stringify({
        ledgerId,
        transactionRecordIds: [
          transactionRecordId,
          transactionRecordId,
          merchantId,
        ],
      }),
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      method: "POST",
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(summary);
    expect(voidMany).toHaveBeenCalledWith({
      ledgerId,
      transactionRecordIds: [transactionRecordId, merchantId],
    });
    expect(mocks.revalidateTransactionMutation).toHaveBeenCalled();
  });

  it("不是账本成员时返回 404 且不读取", async () => {
    const getGroupPage = vi.fn();
    const { app, getAccessibleLedger } = createApp({ getGroupPage });
    getAccessibleLedger.mockRejectedValue(
      new NotFoundError("ledger_invalid", "账本不存在或无权访问。"),
    );

    const response = await app.request(
      `/transactions/groups?ledgerId=${ledgerId}`,
    );

    expect(response.status).toBe(404);
    expect(getGroupPage).not.toHaveBeenCalled();
  });
});
