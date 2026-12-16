// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { getAuthContext } from "internal/shared/auth/authContext";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";

function createSupabaseStub(
  claims: { sub?: string; email?: string } | null,
  error: Error | null = null,
) {
  return {
    auth: {
      getClaims: vi.fn().mockResolvedValue({
        data: claims ? { claims } : null,
        error,
      }),
    },
  } as unknown as AuthenticatedSupabaseClient;
}

describe("getAuthContext", () => {
  it("已登录时返回 isAuthenticated: true 与用户信息", async () => {
    const supabase = createSupabaseStub({
      email: "user@example.com",
      sub: "user-1",
    });

    await expect(getAuthContext(supabase)).resolves.toEqual({
      email: "user@example.com",
      isAuthenticated: true,
      userId: "user-1",
    });
  });

  it.each([
    { claims: null, error: null },
    { claims: null, error: new Error("invalid token") },
    { claims: { sub: "user-1" }, error: new Error("invalid signature") },
    { claims: { sub: "" }, error: null },
    { claims: { email: "user@example.com" }, error: null },
  ])("无会话或 claims 无效时返回未登录", async ({ claims, error }) => {
    const supabase = createSupabaseStub(claims, error);

    await expect(getAuthContext(supabase)).resolves.toEqual({
      email: null,
      isAuthenticated: false,
      userId: null,
    });
  });

  it("claims 没有邮箱时仍返回已登录用户", async () => {
    await expect(
      getAuthContext(createSupabaseStub({ sub: "user-1" })),
    ).resolves.toEqual({
      email: null,
      isAuthenticated: true,
      userId: "user-1",
    });
  });
});
