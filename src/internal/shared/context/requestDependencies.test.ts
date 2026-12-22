// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

vi.mock("internal/shared/supabase/authenticatedClient", () => ({
  createAuthenticatedSupabaseClient: vi.fn().mockResolvedValue({
    auth: {
      getClaims: vi.fn().mockResolvedValue({
        data: { claims: { email: "a@b.com", sub: "u1" } },
        error: null,
      }),
    },
  }),
}));

import { createRequestDependencies } from "internal/shared/context/requestDependencies";
import { createAuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";

describe("createRequestDependencies", () => {
  it("组装 requestId、logger、auth 和 supabase", async () => {
    const dependencies = await createRequestDependencies();

    expect(dependencies.requestId).toEqual(expect.any(String));
    expect(dependencies.auth).toEqual({
      email: "a@b.com",
      isAuthenticated: true,
      userId: "u1",
    });
    expect(dependencies.logger).toBeDefined();
    expect(dependencies.supabase).toBeDefined();
  });

  it("每次调用生成不同的 requestId", async () => {
    const first = await createRequestDependencies();
    const second = await createRequestDependencies();

    expect(first.requestId).not.toBe(second.requestId);
  });

  it("后台上传时把请求 ID 交给 Supabase Client", async () => {
    await createRequestDependencies({
      clientRequestId: "12700000-0000-4000-8000-000000000001",
    });

    expect(createAuthenticatedSupabaseClient).toHaveBeenLastCalledWith({
      clientRequestId: "12700000-0000-4000-8000-000000000001",
    });
  });
});
