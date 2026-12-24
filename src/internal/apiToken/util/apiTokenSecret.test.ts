// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  generateApiTokenSecret,
  hashApiToken,
  isApiTokenFormat,
} from "internal/apiToken/util/apiTokenSecret";

describe("apiTokenSecret", () => {
  it("生成的令牌符合格式，哈希与开头几位对应原文", () => {
    const secret = generateApiTokenSecret();

    expect(isApiTokenFormat(secret.token)).toBe(true);
    expect(secret.hash).toBe(hashApiToken(secret.token));
    expect(secret.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(secret.token.startsWith(secret.displayPrefix)).toBe(true);
    expect(secret.displayPrefix).toHaveLength(8);
  });

  it("每次生成的令牌都不同", () => {
    expect(generateApiTokenSecret().token).not.toBe(
      generateApiTokenSecret().token,
    );
  });

  it("不符合格式的字符串不算令牌", () => {
    expect(isApiTokenFormat("kn_short")).toBe(false);
    expect(isApiTokenFormat(`xx_${"a".repeat(43)}`)).toBe(false);
    expect(isApiTokenFormat(`kn_${"a".repeat(42)}!`)).toBe(false);
  });
});
