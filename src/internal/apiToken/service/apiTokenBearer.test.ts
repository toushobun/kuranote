// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { apiTokenErrorCodes } from "internal/apiToken/errors";
import { createApiTokenBearerAuthenticator } from "internal/apiToken/service/apiTokenBearer";

const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
const authenticated = {
  canWrite: true,
  ledgerId: "00000000-0000-4000-8000-000000000032",
  tokenId: "00000000-0000-4000-8000-000000000701",
  userId: "00000000-0000-4000-8000-000000000031",
};

describe("createApiTokenBearerAuthenticator", () => {
  it("令牌有效时返回用户与令牌权限", async () => {
    const authenticate = vi.fn().mockResolvedValue(authenticated);
    const authenticator = createApiTokenBearerAuthenticator({
      createAuthService: () => ({ authenticate }),
      isSigningConfigured: () => true,
    });

    await expect(authenticator("kn_token", logger)).resolves.toEqual({
      apiToken: {
        canWrite: true,
        ledgerId: authenticated.ledgerId,
        tokenId: authenticated.tokenId,
      },
      userId: authenticated.userId,
    });
    expect(authenticate).toHaveBeenCalledWith("kn_token");
  });

  it("令牌无效时返回 401", async () => {
    const authenticator = createApiTokenBearerAuthenticator({
      createAuthService: () => ({
        authenticate: vi.fn().mockResolvedValue(null),
      }),
      isSigningConfigured: () => true,
    });

    await expect(authenticator("kn_token", logger)).rejects.toMatchObject({
      code: apiTokenErrorCodes.invalid,
    });
  });

  it("服务器没有配置签名密钥时不查令牌，直接返回 401", async () => {
    const authenticate = vi.fn();
    const authenticator = createApiTokenBearerAuthenticator({
      createAuthService: () => ({ authenticate }),
      isSigningConfigured: () => false,
    });

    await expect(authenticator("kn_token", logger)).rejects.toMatchObject({
      code: apiTokenErrorCodes.notConfigured,
    });
    expect(authenticate).not.toHaveBeenCalled();
  });
});
