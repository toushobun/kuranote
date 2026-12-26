// @vitest-environment node

import { OpenAPIHono } from "@hono/zod-openapi";
import { describe, expect, it, vi } from "vitest";

import { apiTokenErrorCodes } from "internal/apiToken/errors";
import { apiTokenScopeMiddleware } from "internal/apiToken/middleware/apiTokenScopeMiddleware";
import type { AppEnv } from "internal/appEnv";
import type { RequestContainer } from "internal/container";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import { errorHandlingMiddleware } from "internal/shared/http/errorResponse";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const otherLedgerId = "00000000-0000-4000-8000-000000000099";
const userId = "00000000-0000-4000-8000-000000000031";
const tokenId = "00000000-0000-4000-8000-000000000701";

function tokenAuth(canWrite: boolean): RequestDependencies["auth"] {
  return {
    apiToken: { canWrite, ledgerId, tokenId },
    email: null,
    isAuthenticated: true,
    userId,
  };
}

const cookieAuth: RequestDependencies["auth"] = {
  email: "user@example.com",
  isAuthenticated: true,
  userId,
};

function createApp(auth: RequestDependencies["auth"]) {
  const handler = vi.fn();
  const app = new OpenAPIHono<AppEnv>().basePath("/api");
  app.use("*", async (c, next) => {
    c.set("container", {} as RequestContainer);
    c.set("requestDependencies", {
      auth,
      logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
      requestId: "request-1",
      supabase: {} as never,
    });
    c.set("requestId", "request-1");
    await next();
  });
  app.use("*", apiTokenScopeMiddleware);
  app.onError(errorHandlingMiddleware);

  // 与真实路由一样，各模块 Router 挂在同一个 basePath 下、各自带 use() 中间件。
  const accounts = new OpenAPIHono<AppEnv>();
  accounts.use("*", async (_c, next) => next());
  accounts.get("/:ledgerId/accounts", (c) => {
    handler("listAccounts");
    return c.json({ ok: true });
  });
  accounts.delete("/:ledgerId/accounts/:accountId", (c) => {
    handler("archiveAccount");
    return c.json({ ok: true });
  });
  const merchants = new OpenAPIHono<AppEnv>();
  merchants.post("/:ledgerId/merchants", (c) => {
    handler("createMerchant");
    return c.json({ ok: true }, 201);
  });
  const transactions = new OpenAPIHono<AppEnv>();
  transactions.get("/groups", (c) => {
    handler("listGroups");
    return c.json({ ok: true });
  });
  transactions.post("/", async (c) => {
    handler("createTransaction", await c.req.json());
    return c.json({ ok: true }, 201);
  });
  transactions.patch("/:transactionRecordId", (c) => {
    handler("updateTransaction");
    return c.json({ ok: true });
  });
  transactions.delete("/:transactionRecordId", (c) => {
    handler("deleteTransaction");
    return c.json({ ok: true });
  });
  app.route("/ledgers", accounts);
  app.route("/ledgers", merchants);
  app.route("/transactions", transactions);
  return { app, handler };
}

async function expectForbidden(response: Response, code: string) {
  expect(response.status).toBe(403);
  const body = await response.json();
  expect(body.error).toMatchObject({
    code,
    requestId: "request-1",
    status: 403,
  });
}

const jsonHeaders = { "content-type": "application/json" };

describe("apiTokenScopeMiddleware", () => {
  it("令牌可以读取自己账本的白名单接口", async () => {
    const { app, handler } = createApp(tokenAuth(false));

    const response = await app.request(`/api/ledgers/${ledgerId}/accounts`);

    expect(response.status).toBe(200);
    expect(handler).toHaveBeenCalledWith("listAccounts");
  });

  it("路径里的账本不是令牌的账本时返回 403", async () => {
    const { app, handler } = createApp(tokenAuth(true));

    const response = await app.request(
      `/api/ledgers/${otherLedgerId}/accounts`,
    );

    await expectForbidden(response, apiTokenErrorCodes.ledgerForbidden);
    expect(handler).not.toHaveBeenCalled();
  });

  it("查询参数里的账本必须是令牌的账本", async () => {
    const { app, handler } = createApp(tokenAuth(false));

    const allowed = await app.request(
      `/api/transactions/groups?ledgerId=${ledgerId}`,
    );
    const denied = await app.request(
      `/api/transactions/groups?ledgerId=${otherLedgerId}`,
    );
    const missing = await app.request("/api/transactions/groups");

    expect(allowed.status).toBe(200);
    await expectForbidden(denied, apiTokenErrorCodes.ledgerForbidden);
    await expectForbidden(missing, apiTokenErrorCodes.ledgerForbidden);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("可记账令牌按请求体里的账本记账，请求体仍能被后续读取", async () => {
    const { app, handler } = createApp(tokenAuth(true));
    const body = { ledgerId, note: "午餐" };

    const response = await app.request("/api/transactions", {
      body: JSON.stringify(body),
      headers: jsonHeaders,
      method: "POST",
    });

    expect(response.status).toBe(201);
    expect(handler).toHaveBeenCalledWith("createTransaction", body);
  });

  it("请求体里的账本不是令牌的账本时返回 403", async () => {
    const { app, handler } = createApp(tokenAuth(true));

    const response = await app.request("/api/transactions", {
      body: JSON.stringify({ ledgerId: otherLedgerId }),
      headers: jsonHeaders,
      method: "POST",
    });

    await expectForbidden(response, apiTokenErrorCodes.ledgerForbidden);
    expect(handler).not.toHaveBeenCalled();
  });

  it("可记账令牌能修改自己账本的记录，只读令牌和其他账本不行", async () => {
    const path = "/api/transactions/00000000-0000-4000-8000-000000000046";
    const patch = (ledger: string) => ({
      body: JSON.stringify({ ledgerId: ledger }),
      headers: jsonHeaders,
      method: "PATCH",
    });
    const writable = createApp(tokenAuth(true));
    const readOnly = createApp(tokenAuth(false));

    const allowed = await writable.app.request(path, patch(ledgerId));
    const otherLedger = await writable.app.request(path, patch(otherLedgerId));
    const denied = await readOnly.app.request(path, patch(ledgerId));

    expect(allowed.status).toBe(200);
    expect(writable.handler).toHaveBeenCalledTimes(1);
    await expectForbidden(otherLedger, apiTokenErrorCodes.ledgerForbidden);
    await expectForbidden(denied, apiTokenErrorCodes.readOnly);
    expect(readOnly.handler).not.toHaveBeenCalled();
  });

  it("请求体不是 JSON 时返回 400", async () => {
    const { app, handler } = createApp(tokenAuth(true));

    const response = await app.request("/api/transactions", {
      body: "{",
      headers: jsonHeaders,
      method: "POST",
    });

    expect(response.status).toBe(400);
    expect(handler).not.toHaveBeenCalled();
  });

  it("只读令牌不能记账或新增商家", async () => {
    const { app, handler } = createApp(tokenAuth(false));

    const transaction = await app.request("/api/transactions", {
      body: JSON.stringify({ ledgerId }),
      headers: jsonHeaders,
      method: "POST",
    });
    const merchant = await app.request(`/api/ledgers/${ledgerId}/merchants`, {
      body: JSON.stringify({ name: "便利店" }),
      headers: jsonHeaders,
      method: "POST",
    });

    await expectForbidden(transaction, apiTokenErrorCodes.readOnly);
    await expectForbidden(merchant, apiTokenErrorCodes.readOnly);
    expect(handler).not.toHaveBeenCalled();
  });

  it("不在白名单的接口（如删除）即使可记账也返回 403", async () => {
    const { app, handler } = createApp(tokenAuth(true));

    const response = await app.request(
      `/api/ledgers/${ledgerId}/accounts/00000000-0000-4000-8000-000000000045`,
      { method: "DELETE" },
    );

    await expectForbidden(response, apiTokenErrorCodes.routeForbidden);
    expect(handler).not.toHaveBeenCalled();
  });

  it("可记账令牌只能删除自己账本的单条记录，只读令牌不能删除", async () => {
    const recordPath = "/api/transactions/00000000-0000-4000-8000-000000000046";
    const writable = createApp(tokenAuth(true));
    const readOnly = createApp(tokenAuth(false));

    const allowed = await writable.app.request(
      `${recordPath}?ledgerId=${ledgerId}`,
      { method: "DELETE" },
    );
    const otherLedger = await writable.app.request(
      `${recordPath}?ledgerId=${otherLedgerId}`,
      { method: "DELETE" },
    );
    const readOnlyResponse = await readOnly.app.request(
      `${recordPath}?ledgerId=${ledgerId}`,
      { method: "DELETE" },
    );

    expect(allowed.status).toBe(200);
    expect(writable.handler).toHaveBeenCalledTimes(1);
    expect(writable.handler).toHaveBeenCalledWith("deleteTransaction");
    await expectForbidden(otherLedger, apiTokenErrorCodes.ledgerForbidden);
    await expectForbidden(readOnlyResponse, apiTokenErrorCodes.readOnly);
    expect(readOnly.handler).not.toHaveBeenCalled();
  });

  it("网页登录的请求不受限制", async () => {
    const { app, handler } = createApp(cookieAuth);

    const response = await app.request(
      `/api/ledgers/${otherLedgerId}/accounts/00000000-0000-4000-8000-000000000045`,
      { method: "DELETE" },
    );

    expect(response.status).toBe(200);
    expect(handler).toHaveBeenCalledWith("archiveAccount");
  });

  it("不存在的路径照常交给 404 处理", async () => {
    const { app } = createApp(tokenAuth(true));

    const response = await app.request("/api/unknown");

    expect(response.status).toBe(404);
  });
});
