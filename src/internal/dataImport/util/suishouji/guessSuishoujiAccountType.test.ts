import { describe, expect, it } from "vitest";

import { guessSuishoujiAccountType } from "./guessSuishoujiAccountType";

describe("guessSuishoujiAccountType", () => {
  it.each([
    ["日元现金", "cash"],
    ["📒 JCB", "credit_card"],
    ["招商信用卡", "credit_card"],
    ["🔵 微信", "e_money"],
    ["🚙 ICOCA", "e_money"],
    ["📘 Debit", "bank"],
    ["工商银行卡", "bank"],
    ["📙 Rakuten", "other"],
  ])("「%s」猜为 %s", (name, type) => {
    expect(guessSuishoujiAccountType(name)).toBe(type);
  });
});
