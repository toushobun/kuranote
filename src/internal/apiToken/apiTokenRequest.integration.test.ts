// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiTokenErrorCodes } from "internal/apiToken/errors";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const otherLedgerId = "00000000-0000-4000-8000-000000000099";
const userId = "00000000-0000-4000-8000-000000000031";
const tokenId = "00000000-0000-4000-8000-000000000701";
const validToken = `kn_${"a".repeat(43)}`;

const mocks = vi.hoisted(() => ({
  authenticateBearer: vi.fn(),
  createApiTokenRequestDependencies: vi.fn(),
  createRequestDependencies: vi.fn(),
}));

vi.mock("internal/apiToken/service/apiTokenBearer", () => ({
  createApiTokenBearerAuthenticator: () => mocks.authenticateBearer,
}));

vi.mock("internal/shared/context/requestDependencies", () => ({
  createApiTokenRequestDependencies: mocks.createApiTokenRequestDependencies,
  createRequestDependencies: mocks.createRequestDependencies,
}));

const { apiRouter } = await import("internal/router");
const { AuthenticationError } = await import("internal/shared/errors/appError");

function stubDependencies(auth: unknown) {
  return {
    auth,
    logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
    requestId: "request-1",
    // 白名单拦截发生在 Service 之前；放行后的读取用不到真实数据库。
    supabase: {} as never,
  };
}

describe("API 令牌请求（真实 Master Router）", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticateBearer.mockResolvedValue({
      apiToken: { canWrite: true, ledgerId, tokenId },
      userId,
    });
    mocks.createApiTokenRequestDependencies.mockImplementation(
      ({ apiToken }: { apiToken: unknown }) =>
        stubDependencies({
          apiToken,
          email: null,
          isAuthenticated: true,
          userId,
        }),
    );
    mocks.createRequestDependencies.mockResolvedValue(
      stubDependencies({ email: null, isAuthenticated: false, userId: null }),
    );
  });

  it("带令牌的请求按令牌认证，不读 Cookie，并转交 Idempotency-Key", async () => {
    const idempotencyKey = "00000000-0000-4000-8000-00000000aaaa";

    await apiRouter.request(`/api/ledgers/${otherLedgerId}/accounts`, {
      headers: {
        authorization: `Bearer ${validToken}`,
        "idempotency-key": idempotencyKey,
      },
    });

    expect(mocks.authenticateBearer).toHaveBeenCalledWith(
      validToken,
      expect.anything(),
    );
    expect(mocks.createRequestDependencies).not.toHaveBeenCalled();
    expect(mocks.createApiTokenRequestDependencies).toHaveBeenCalledWith(
      expect.objectContaining({
        apiToken: { canWrite: true, ledgerId, tokenId },
        clientRequestId: idempotencyKey,
        userId,
      }),
    );
  });

  it("令牌无效时返回 401，不退回 Cookie 登录", async () => {
    mocks.authenticateBearer.mockRejectedValue(
      new AuthenticationError(apiTokenErrorCodes.invalid, "无效"),
    );

    const response = await apiRouter.request(
      `/api/ledgers/${ledgerId}/accounts`,
      { headers: { authorization: `Bearer ${validToken}` } },
    );

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toMatchObject({
      code: apiTokenErrorCodes.invalid,
      status: 401,
    });
    expect(body.error.requestId).toEqual(expect.any(String));
    expect(mocks.createRequestDependencies).not.toHaveBeenCalled();
  });

  it("令牌不能批量删除记录，也不能管理令牌", async () => {
    const headers = {
      authorization: `Bearer ${validToken}`,
      "content-type": "application/json",
    };

    const batchVoidResponse = await apiRouter.request(
      "/api/transactions/batch-delete",
      { body: JSON.stringify({ ledgerId }), headers, method: "POST" },
    );
    const createTokenResponse = await apiRouter.request("/api/api-tokens", {
      body: JSON.stringify({}),
      headers,
      method: "POST",
    });
    const settingsResponse = await apiRouter.request(
      `/api/ledgers/${ledgerId}/settings`,
      { body: JSON.stringify({}), headers, method: "PATCH" },
    );

    for (const response of [
      batchVoidResponse,
      createTokenResponse,
      settingsResponse,
    ]) {
      expect(response.status).toBe(403);
      expect((await response.json()).error.code).toBe(
        apiTokenErrorCodes.routeForbidden,
      );
    }
  });

  it("令牌记账的账本必须是令牌的账本；写请求不要求同源", async () => {
    const response = await apiRouter.request("/api/transactions", {
      body: JSON.stringify({ ledgerId: otherLedgerId }),
      headers: {
        authorization: `Bearer ${validToken}`,
        "content-type": "application/json",
      },
      method: "POST",
    });

    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe(
      apiTokenErrorCodes.ledgerForbidden,
    );
  });

  it("令牌记自己账本时通过白名单与同源检查，进入参数校验", async () => {
    const response = await apiRouter.request("/api/transactions", {
      body: JSON.stringify({ ledgerId }),
      headers: {
        authorization: `Bearer ${validToken}`,
        "content-type": "application/json",
      },
      method: "POST",
    });

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("validation_error");
  });

  it("没有令牌的写请求仍要求同源", async () => {
    mocks.createRequestDependencies.mockResolvedValue(
      stubDependencies({
        email: "user@example.com",
        isAuthenticated: true,
        userId,
      }),
    );

    const response = await apiRouter.request("/api/transactions", {
      body: JSON.stringify({ ledgerId }),
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
      },
      method: "POST",
    });

    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe("forbidden");
  });
});
