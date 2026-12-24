// @vitest-environment node

import { generateKeyPairSync, verify } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  isSupabaseAccessTokenSigningConfigured,
  signSupabaseAccessToken,
  supabaseJwtSigningKeyEnv,
} = await import("internal/shared/auth/supabaseAccessToken");

const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "P-256",
});
const jwk = {
  ...privateKey.export({ format: "jwk" }),
  alg: "ES256",
  kid: "kid-1",
};
const env = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  [supabaseJwtSigningKeyEnv]: JSON.stringify(jwk),
};

function decode(part: string) {
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
}

describe("signSupabaseAccessToken", () => {
  it("签出 5 分钟有效、带 kid 的 ES256 用户 JWT", () => {
    const now = new Date("2026-12-24T00:00:00.000Z");
    const token = signSupabaseAccessToken(
      { extraClaims: { api_token_id: "token-1" }, now, userId: "user-1" },
      env,
    );
    const [header, payload, signature] = token.split(".");

    expect(decode(header!)).toEqual({ alg: "ES256", kid: "kid-1", typ: "JWT" });
    expect(decode(payload!)).toMatchObject({
      api_token_id: "token-1",
      aud: "authenticated",
      exp: now.getTime() / 1000 + 300,
      iss: "https://example.supabase.co/auth/v1",
      role: "authenticated",
      sub: "user-1",
    });
    expect(
      verify(
        "sha256",
        Buffer.from(`${header}.${payload}`),
        { dsaEncoding: "ieee-p1363", key: publicKey },
        Buffer.from(signature!, "base64url"),
      ),
    ).toBe(true);
  });

  it("没配置或格式不对时视为未启用", () => {
    expect(isSupabaseAccessTokenSigningConfigured(env)).toBe(true);
    expect(isSupabaseAccessTokenSigningConfigured({})).toBe(false);
    expect(
      isSupabaseAccessTokenSigningConfigured({
        [supabaseJwtSigningKeyEnv]: "not json",
      }),
    ).toBe(false);
    expect(() => signSupabaseAccessToken({ userId: "user-1" }, {})).toThrow();
  });
});
