// @vitest-environment node

import { describe, expect, it } from "vitest";

import { readBearerToken } from "internal/shared/middleware/requestContextMiddleware";

describe("readBearerToken", () => {
  it("读取 Bearer 令牌，大小写不限", () => {
    expect(readBearerToken("Bearer kn_abc")).toBe("kn_abc");
    expect(readBearerToken("bearer kn_abc ")).toBe("kn_abc");
  });

  it("没有或不是 Bearer 时返回 null", () => {
    expect(readBearerToken(undefined)).toBeNull();
    expect(readBearerToken("Basic abc")).toBeNull();
    expect(readBearerToken("Bearer")).toBeNull();
  });
});
