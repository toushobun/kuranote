// @vitest-environment node

import { OpenAPIHono } from "@hono/zod-openapi";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";

import { routePaths } from "config/paths";
import { accountLoadErrorMessages } from "internal/account/errors";
import { accountRouter } from "internal/account/router";
import type { AppEnv } from "internal/appEnv";
import type { RequestContainer } from "internal/container";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import {
  AuthorizationError,
  NotFoundError,
  RepositoryError,
} from "internal/shared/errors/appError";
import {
  concurrentModificationErrorCode,
  getConcurrentModificationErrorMessage,
  createConcurrentModificationError,
} from "internal/shared/errors/concurrentModification";
import {
  errorHandlingMiddleware,
  openApiValidationErrorHook,
} from "internal/shared/http/errorResponse";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const accountId = "00000000-0000-4000-8000-000000000045";
const holderUserId = "00000000-0000-4000-8000-000000000041";
const authenticated: RequestDependencies["auth"] = {
  email: "user@example.com",
  isAuthenticated: true,
  userId,
};
const requestHeaders = {
  "content-type": "application/json",
  origin: "https://kuranote.example",
};

function createContainer(
  overrides: Partial<RequestContainer["account"]["service"]> = {},
): RequestContainer {
  return {
    exchangeRate: {} as RequestContainer["exchangeRate"],
    account: {
      service: {
        fetchIcon: vi.fn(),
        downloadAvatarImage: vi.fn(),
        uploadAvatarImage: vi.fn(),
        archive: vi.fn(),
        create: vi.fn(),
        getTransactionContext: vi.fn(),
        getView: vi.fn(),
        getCreateFormOptions: vi.fn(),
        listTransactionHolderOptions: vi.fn(),
        listTransactionOptions: vi.fn(),
        listTransactionOptionsWithHolders: vi.fn(),
        update: vi.fn(),
        ...overrides,
      },
    },
    auth: {} as RequestContainer["auth"],
    category: {} as RequestContainer["category"],
    apiToken: {} as RequestContainer["apiToken"],
    activityLog: {} as RequestContainer["activityLog"],
    recurring: {} as RequestContainer["recurring"],
    dataImport: {} as RequestContainer["dataImport"],
    dataExport: {} as RequestContainer["dataExport"],
    ledger: {} as RequestContainer["ledger"],
    merchant: {} as RequestContainer["merchant"],
    statistics: {} as RequestContainer["statistics"],
    transaction: {} as RequestContainer["transaction"],
    user: {} as RequestContainer["user"],
  };
}

function createApp(
  container: RequestContainer,
  auth: RequestDependencies["auth"] = authenticated,
) {
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: openApiValidationErrorHook,
  });
  app.use("*", async (c, next) => {
    c.set("container", container);
    c.set("requestId", "request-1");
    c.set("requestDependencies", {
      auth,
      logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
      requestId: "request-1",
      supabase: {} as never,
    });
    await next();
  });
  app.onError(errorHandlingMiddleware);
  app.route("/ledgers", accountRouter);
  return app;
}

function createBody() {
  return {
    currency: "JPY",
    holderUserIds: [holderUserId],
    initialBalance: 1000,
    name: "现金",
    type: "cash",
  } as const;
}

function createUpdateBody() {
  return {
    currency: "JPY",
    holderUserIds: [holderUserId],
    name: "现金",
    type: "cash",
  } as const;
}

describe("account router", () => {
  beforeEach(() => vi.clearAllMocks());

  it("读取账户页面数据时返回 200 且不触发缓存失效", async () => {
    const view = {
      accounts: [],
      baseCurrency: "JPY",
      canManageAccounts: true,
      canWriteTransactions: true,
      holderOptions: [],
    };
    const getView = vi.fn().mockResolvedValue(view);
    const app = createApp(createContainer({ getView }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts`,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(view);
    expect(getView).toHaveBeenCalledWith({ ledgerId, userId });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("创建账户时调用 Service 并只在成功后刷新账户页面", async () => {
    const create = vi.fn().mockResolvedValue({ accountId });
    const app = createApp(createContainer({ create }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts`,
      {
        body: JSON.stringify(createBody()),
        headers: requestHeaders,
        method: "POST",
      },
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ accountId });
    expect(create).toHaveBeenCalledWith({
      ...createBody(),
      holderPlaceholderId: null,
      ledgerId,
      userId,
    });
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.accounts);
  });

  it("创建请求参数无效时返回 400 且不调用 Service", async () => {
    const create = vi.fn();
    const app = createApp(createContainer({ create }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts`,
      {
        body: JSON.stringify({ ...createBody(), currency: "JP" }),
        headers: requestHeaders,
        method: "POST",
      },
    );

    expect(response.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("创建请求允许空持有人列表", async () => {
    const create = vi.fn().mockResolvedValue({ accountId });
    const app = createApp(createContainer({ create }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts`,
      {
        body: JSON.stringify({ ...createBody(), holderUserIds: [] }),
        headers: requestHeaders,
        method: "POST",
      },
    );

    expect(response.status).toBe(201);
    expect(create).toHaveBeenCalledWith({
      ...createBody(),
      holderPlaceholderId: null,
      holderUserIds: [],
      ledgerId,
      userId,
    });
  });

  it("更新请求可以指定占位持有人", async () => {
    const placeholderId = "00000000-0000-4000-8000-000000000061";
    const update = vi.fn().mockResolvedValue(undefined);
    const app = createApp(createContainer({ update }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts/${accountId}`,
      {
        body: JSON.stringify({
          ...createUpdateBody(),
          holderPlaceholderId: placeholderId,
          holderUserIds: [],
        }),
        headers: requestHeaders,
        method: "PATCH",
      },
    );

    expect(response.status).toBe(200);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        holderPlaceholderId: placeholderId,
        holderUserIds: [],
      }),
    );
  });

  it("更新账户时可以传停用状态（#1597）", async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    const app = createApp(createContainer({ update }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts/${accountId}`,
      {
        body: JSON.stringify({ ...createUpdateBody(), isDisabled: true }),
        headers: requestHeaders,
        method: "PATCH",
      },
    );

    expect(response.status).toBe(200);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ isDisabled: true }),
    );
  });

  it("更新账户成功时传递路径和请求参数并刷新账户页面", async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    const app = createApp(createContainer({ update }));
    const updateBody = createUpdateBody();

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts/${accountId}`,
      {
        body: JSON.stringify(updateBody),
        headers: requestHeaders,
        method: "PATCH",
      },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({
      ...updateBody,
      accountId,
      holderPlaceholderId: null,
      ledgerId,
      userId,
    });
    expect(revalidatePath).toHaveBeenCalledTimes(4);
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.accounts);
  });

  it("归档账户成功时传递账户、账本和用户并刷新账户页面", async () => {
    const archive = vi.fn().mockResolvedValue(undefined);
    const app = createApp(createContainer({ archive }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts/${accountId}`,
      { headers: { origin: "https://kuranote.example" }, method: "DELETE" },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(archive).toHaveBeenCalledWith({ accountId, ledgerId, userId });
    expect(revalidatePath).toHaveBeenCalledTimes(4);
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.accounts);
  });

  it("Service 拒绝更新时返回 403 且不触发缓存失效", async () => {
    const update = vi
      .fn()
      .mockRejectedValue(
        new AuthorizationError("permission_denied", "没有权限"),
      );
    const app = createApp(createContainer({ update }));
    const updateBody = createUpdateBody();

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts/${accountId}`,
      {
        body: JSON.stringify(updateBody),
        headers: requestHeaders,
        method: "PATCH",
      },
    );

    expect(response.status).toBe(403);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    ["POST", "create", `/ledgers/${ledgerId}/accounts`, createBody()],
    [
      "PATCH",
      "update",
      `/ledgers/${ledgerId}/accounts/${accountId}`,
      createUpdateBody(),
    ],
  ] as const)(
    "%s 并发冲突时返回可重试的 409 且不触发缓存失效（#816）",
    async (method, operation, path, body) => {
      const handler = vi
        .fn()
        .mockRejectedValue(createConcurrentModificationError());
      const app = createApp(createContainer({ [operation]: handler }));

      const response = await app.request(`https://kuranote.example${path}`, {
        body: JSON.stringify(body),
        headers: requestHeaders,
        method,
      });

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({
        error: {
          code: concurrentModificationErrorCode,
          message: getConcurrentModificationErrorMessage(),
          requestId: "request-1",
          status: 409,
        },
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it("资源不存在时真实入口返回统一 404", async () => {
    const getView = vi
      .fn()
      .mockRejectedValue(
        new NotFoundError("ledger_invalid", "账本不存在或无法访问。"),
      );
    const app = createApp(createContainer({ getView }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts`,
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: {
        code: "ledger_invalid",
        message: "账本不存在或无法访问。",
        requestId: "request-1",
        status: 404,
      },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("Repository 失败时真实入口返回安全 500", async () => {
    const getView = vi
      .fn()
      .mockRejectedValue(
        new RepositoryError(
          "accounts_load_failed",
          accountLoadErrorMessages.listLoadFailed,
        ),
      );
    const app = createApp(createContainer({ getView }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts`,
    );
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({
      error: {
        code: "accounts_load_failed",
        message: accountLoadErrorMessages.listLoadFailed,
        requestId: "request-1",
        status: 500,
      },
    });
    expect(JSON.stringify(body)).not.toContain("database");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("缺少同源 Origin 的删除请求返回 403 且不调用 Service", async () => {
    const archive = vi.fn();
    const app = createApp(createContainer({ archive }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/accounts/${accountId}`,
      { method: "DELETE" },
    );

    expect(response.status).toBe(403);
    expect(archive).not.toHaveBeenCalled();
  });
});
