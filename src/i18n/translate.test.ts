import { describe, expect, it } from "vitest";

import { translate } from "./translate";

describe("translate", () => {
  it("按 key 取简体中文文案", () => {
    expect(translate("apiToken.title")).toBe("API 令牌");
  });

  it("把占位符换成传入的值", () => {
    expect(translate("apiToken.revokeTitle", { name: "GPT 记账" })).toBe(
      "作废「GPT 记账」？",
    );
  });
});
