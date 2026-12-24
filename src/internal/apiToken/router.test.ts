// @vitest-environment node

import { OpenAPIHono } from "@hono/zod-openapi";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiTokenErrorCodes } from "internal/apiToken/errors";
import { apiTokenRouter } from "internal/apiToken/router";
import type { ApiTokenService } from "internal/apiToken/service/apiTokenService";
import type { AppEnv } from "internal/appEnv";
import type { RequestContainer } from "internal/container";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import {
  errorHandlingMiddleware,
  openApiValidationErrorHook,
} from "internal/shared/http/errorResponse";

const mocks = vi.hoisted(() => ({ revalidateApiTokenMutation: vi.fn() }));

vi.mock("internal/apiToken/adapter/next/revalidate", () => ({
  revalidateApiTokenMutation: mocks.revalidateApiTokenMutation,
}));

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const tokenId = "00000000-0000-4000-8000-000000000701";
const summary = {
  canWrite: true,
  createdAt: "2026-12-24T00:00:00.000Z",
  expiresAt: null,
  id: tokenId,
  lastUsedAt: null,
  ledgerId,
  name: "GPT",
  revokedAt: null,
  tokenPrefix: "kn_abcde",
};
const cookieAuth: RequestDependencies["auth"] = {
  email: "user@example.com",
  isAuthenticated: true,
  userId,
};
const tokenAuth: RequestDependencies["auth"] = {
  apiToken: { canWrite: false, ledgerId, tokenId },
  email: null,
  isAuthenticated: true,
  userId,
};
const writeHeaders = {
  "content-type": "application/json",
  origin: "http://localhost",
};

function createApp(auth: RequestDependencies["auth"] = cookieAuth) {
  const service = {
    create: vi.fn().mockResolvedValue({ ...summary, token: "kn_secret" }),
    list: vi.fn().mockResolvedValue([summary]),
    revoke: vi.fn().mockResolvedValue(undefined),
  } satisfies ApiTokenService;
  const createService = vi.fn().mockReturnValue(service);
  const getAccessibleLedger = vi.fn().mockResolvedValue({
    baseCurrency: "JPY",
    currentUserRole: "owner",
    id: ledgerId,
    name: "家庭账本",
  });
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: openApiValidationErrorHook,
  });
  app.use("*", async (c, next) => {
    c.set("container", {
      apiToken: { createService },
      ledger: { currentLedgerService: { getAccessibleLedger } },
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
  app.route("/api-tokens", apiTokenRouter);
  return { app, createService, getAccessibleLedger, service };
}

describe("apiTokenRouter", () => {
  beforeEach(() => vi.clearAllMocks());

  it("列出当前用户的令牌", async () => {
    const { app, createService } = createApp();

    const response = await app.request("/api-tokens");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ tokens: [summary] });
    expect(createService).toHaveBeenCalledWith(userId);
  });

  it("生成令牌返回 201 与只显示一次的原文", async () => {
    const { app, service } = createApp();
    const input = { canWrite: true, ledgerId, lifetime: "never", name: "GPT" };

    const response = await app.request("/api-tokens", {
      body: JSON.stringify(input),
      headers: writeHeaders,
      method: "POST",
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ token: "kn_secret" });
    expect(service.create).toHaveBeenCalledWith(input);
    expect(mocks.revalidateApiTokenMutation).toHaveBeenCalledOnce();
  });

  it("有效期选项不对时返回 400", async () => {
    const { app, service } = createApp();

    const response = await app.request("/api-tokens", {
      body: JSON.stringify({
        canWrite: true,
        ledgerId,
        lifetime: "forever",
        name: "GPT",
      }),
      headers: writeHeaders,
      method: "POST",
    });

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toMatchObject({
      code: "validation_error",
      requestId: "request-1",
      status: 400,
    });
    expect(service.create).not.toHaveBeenCalled();
  });

  it("作废令牌", async () => {
    const { app, service } = createApp();

    const response = await app.request(`/api-tokens/${tokenId}`, {
      headers: { origin: "http://localhost" },
      method: "DELETE",
    });

    expect(response.status).toBe(200);
    expect(service.revoke).toHaveBeenCalledWith(tokenId);
    expect(mocks.revalidateApiTokenMutation).toHaveBeenCalledOnce();
  });

  it("令牌读取自己的账本与权限", async () => {
    const { app, getAccessibleLedger } = createApp(tokenAuth);

    const response = await app.request("/api-tokens/current");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      canWrite: false,
      ledgerId,
      ledgerName: "家庭账本",
    });
    expect(getAccessibleLedger).toHaveBeenCalledWith({ ledgerId, userId });
  });

  it("网页登录读取当前令牌返回 401", async () => {
    const { app } = createApp();

    const response = await app.request("/api-tokens/current");

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toMatchObject({
      code: apiTokenErrorCodes.tokenRequired,
      status: 401,
    });
  });
});
