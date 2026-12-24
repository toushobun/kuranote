import { describe, expect, it } from "vitest";

import {
  batchMutationLimit,
  parseBatchIds,
} from "internal/shared/schema/batchIds";

const uuid = "00000000-0000-4000-8000-000000000001";

describe("parseBatchIds（#1327）", () => {
  it("去掉重复的 id", () => {
    expect(parseBatchIds([uuid, uuid], "invalid")).toEqual({
      ok: true,
      value: [uuid],
    });
  });

  it("空数组、非 UUID、超过上限都不通过", () => {
    expect(parseBatchIds([], "invalid")).toEqual({
      error: "invalid",
      ok: false,
    });
    expect(parseBatchIds(["x"], "invalid").ok).toBe(false);
    expect(parseBatchIds("x", "invalid").ok).toBe(false);
    expect(
      parseBatchIds(Array(batchMutationLimit + 1).fill(uuid), "invalid").ok,
    ).toBe(false);
  });
});
