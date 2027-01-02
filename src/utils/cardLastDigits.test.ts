import { describe, expect, it } from "vitest";

import {
  normalizeCardLastDigitsInput,
  parseCardLastDigits,
} from "./cardLastDigits";

describe("normalizeCardLastDigitsInput", () => {
  it("只留数字（全角转半角），最多 4 位", () => {
    expect(normalizeCardLastDigitsInput("６３a3７99")).toBe("6337");
  });
});

describe("parseCardLastDigits", () => {
  it("去重后返回", () => {
    expect(parseCardLastDigits(["6337", " 6337 ", "1024"])).toEqual([
      "6337",
      "1024",
    ]);
  });

  it("不是 4 位数字或超过 10 个时返回 null", () => {
    expect(parseCardLastDigits(["633"])).toBeNull();
    expect(
      parseCardLastDigits(
        Array.from({ length: 11 }, (_, index) => String(1000 + index)),
      ),
    ).toBeNull();
  });
});
