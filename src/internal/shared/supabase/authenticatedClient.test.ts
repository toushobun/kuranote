// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getCurrentLocale: vi.fn(() => "ja"),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: mocks.createServerClient,
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: vi.fn() }),
}));
vi.mock("i18n/translate", () => ({
  getCurrentLocale: mocks.getCurrentLocale,
}));

import { createAuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";

function sentHeaders() {
  return mocks.createServerClient.mock.calls[0]?.[2].global.headers;
}

describe("createAuthenticatedSupabaseClient", () => {
  beforeEach(() => vi.clearAllMocks());

  it("把界面语言放进请求头，数据库按它建默认分类", async () => {
    await createAuthenticatedSupabaseClient();

    expect(sentHeaders()).toEqual({ "x-app-locale": "ja" });
  });

  it("有请求 ID 时一起带上", async () => {
    await createAuthenticatedSupabaseClient({ clientRequestId: "req-1" });

    expect(sentHeaders()).toEqual({
      "x-app-locale": "ja",
      "x-client-request-id": "req-1",
    });
  });
});
