import { createHash, randomBytes } from "node:crypto";

/** 令牌原文：前缀 + 32 字节随机数（base64url）。 */
const apiTokenPrefix = "kn_";
const apiTokenPattern = /^kn_[A-Za-z0-9_-]{43}$/;
/** 列表里显示的开头几位（含前缀）。 */
const displayPrefixLength = 8;

export type GeneratedApiTokenSecret = {
  displayPrefix: string;
  hash: string;
  token: string;
};

export function hashApiToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isApiTokenFormat(value: string): boolean {
  return apiTokenPattern.test(value);
}

export function generateApiTokenSecret(): GeneratedApiTokenSecret {
  const token = `${apiTokenPrefix}${randomBytes(32).toString("base64url")}`;
  return {
    displayPrefix: token.slice(0, displayPrefixLength),
    hash: hashApiToken(token),
    token,
  };
}
