import { describe, expect, it } from "vitest";

import {
  describeApiToken,
  describeApiTokenUsage,
  getApiTokenStatus,
} from "utils/apiTokenDisplay";

const token = {
  canWrite: true,
  createdAt: "2026-12-24T00:00:00.000Z",
  expiresAt: null,
  id: "00000000-0000-4000-8000-000000000701",
  lastUsedAt: null,
  ledgerId: "00000000-0000-4000-8000-000000000032",
  name: "GPT",
  revokedAt: null,
  tokenPrefix: "kn_abcde",
};

describe("apiTokenDisplay", () => {
  it("区分有效、已过期、已作废", () => {
    const now = new Date("2026-12-24T00:00:00.000Z");
    expect(getApiTokenStatus(token, now)).toBe("active");
    expect(
      getApiTokenStatus(
        { ...token, expiresAt: "2026-12-23T00:00:00.000Z" },
        now,
      ),
    ).toBe("expired");
    expect(
      getApiTokenStatus(
        { ...token, revokedAt: "2026-12-23T00:00:00.000Z" },
        now,
      ),
    ).toBe("revoked");
  });

  it("永久有效不写到期日，有期限时写到期日", () => {
    expect(describeApiToken(token, "家庭账本")).toBe("家庭账本 · 可记账");
    expect(
      describeApiToken(
        { ...token, canWrite: false, expiresAt: "2027-12-24T00:00:00.000Z" },
        "家庭账本",
      ),
    ).toBe("家庭账本 · 只读 · 2027年12月24日到期");
  });

  it("显示令牌开头几位与上次使用时间", () => {
    expect(describeApiTokenUsage(token)).toBe("kn_abcde… · 未使用");
    expect(
      describeApiTokenUsage({
        ...token,
        lastUsedAt: "2026-12-24T06:30:00.000Z",
      }),
    ).toBe("kn_abcde… · 上次使用 12月24日 15:30");
  });
});
