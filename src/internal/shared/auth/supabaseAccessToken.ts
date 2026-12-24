import "server-only";

import { createPrivateKey, sign, type KeyObject } from "node:crypto";

import { z } from "zod";

/**
 * 服务端签发 Supabase 用户 JWT（#1402 API 令牌）。
 *
 * 私钥是导入 Supabase「JWT Signing Keys」并设为当前密钥的同一把 ES256 密钥（JWK），
 * 放在服务端环境变量里；签出的 JWT 与网页登录的 JWT 一样经 RLS 读写。
 */
export const supabaseJwtSigningKeyEnv = "SUPABASE_JWT_SIGNING_KEY";

const accessTokenLifetimeSeconds = 5 * 60;

const signingJwkSchema = z.object({
  alg: z.literal("ES256"),
  crv: z.literal("P-256"),
  d: z.string().min(1),
  kid: z.string().min(1),
  kty: z.literal("EC"),
  x: z.string().min(1),
  y: z.string().min(1),
});

type SigningKey = { key: KeyObject; kid: string };

let cachedSigningKey: { source: string; signingKey: SigningKey } | null = null;

function readSigningKey(source: string | undefined): SigningKey | null {
  if (!source) return null;
  if (cachedSigningKey?.source === source) return cachedSigningKey.signingKey;
  let json: unknown;
  try {
    json = JSON.parse(source);
  } catch {
    return null;
  }
  const parsed = signingJwkSchema.safeParse(json);
  if (!parsed.success) return null;
  const { kid, ...jwk } = parsed.data;
  const signingKey = {
    key: createPrivateKey({ format: "jwk", key: jwk }),
    kid,
  };
  cachedSigningKey = { signingKey, source };
  return signingKey;
}

/** 未配置或格式不对时 API 令牌功能整体不可用（网页登录不受影响）。 */
export function isSupabaseAccessTokenSigningConfigured(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  return readSigningKey(env[supabaseJwtSigningKeyEnv]) !== null;
}

function base64UrlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

export type SupabaseAccessTokenInput = {
  /** 写进 JWT 的附加声明，例如 api_token_id。 */
  extraClaims?: Record<string, string>;
  now?: Date;
  userId: string;
};

export function signSupabaseAccessToken(
  { extraClaims = {}, now = new Date(), userId }: SupabaseAccessTokenInput,
  env: Readonly<Record<string, string | undefined>> = process.env,
): string {
  const signingKey = readSigningKey(env[supabaseJwtSigningKeyEnv]);
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  if (!signingKey || !supabaseUrl) {
    throw new Error("Supabase JWT signing key is not configured.");
  }
  const issuedAt = Math.floor(now.getTime() / 1000);
  const header = { alg: "ES256", kid: signingKey.kid, typ: "JWT" };
  const payload = {
    ...extraClaims,
    aal: "aal1",
    aud: "authenticated",
    exp: issuedAt + accessTokenLifetimeSeconds,
    iat: issuedAt,
    is_anonymous: false,
    iss: `${supabaseUrl.replace(/\/$/, "")}/auth/v1`,
    role: "authenticated",
    sub: userId,
  };
  const signingInput = `${base64UrlJson(header)}.${base64UrlJson(payload)}`;
  const signature = sign("sha256", Buffer.from(signingInput), {
    dsaEncoding: "ieee-p1363",
    key: signingKey.key,
  }).toString("base64url");
  return `${signingInput}.${signature}`;
}
