import { describe, expect, it } from "vitest";
import { repeatItem, repeatRecord } from "test/mocks/merchantRepeat";
import { buildMerchantRepeatPatterns } from "./merchantRepeatPatterns";

describe("merchantRepeatPatterns", () => {
  it("没有记录时返回空列表", () => {
    expect(buildMerchantRepeatPatterns([])).toEqual([]);
  });

  it("分类与备注组合相同算同一种，次数多的在前", () => {
    const patterns = buildMerchantRepeatPatterns([
      repeatRecord("1", [repeatItem("formula")], { amount: "2680" }),
      repeatRecord("2", [repeatItem("diaper", "纸尿裤")], { amount: "3280" }),
      repeatRecord("3", [repeatItem("diaper", "纸尿裤")], { amount: "2980" }),
      repeatRecord("4", [repeatItem("diaper", "纸尿裤")]),
    ]);
    expect(
      patterns.map(({ count, latestRecordId, amount }) => ({
        amount,
        count,
        latestRecordId,
      })),
    ).toEqual([
      { amount: "3280", count: 3, latestRecordId: "2" },
      { amount: "2680", count: 1, latestRecordId: "1" },
    ]);
  });

  it("备注不同、明细组合不同分别算，明细顺序不同算同一种", () => {
    const patterns = buildMerchantRepeatPatterns([
      repeatRecord("1", [repeatItem("diaper", "纸尿裤")]),
      repeatRecord("2", [repeatItem("diaper", "湿巾")]),
      repeatRecord("3", [repeatItem("diaper")]),
      repeatRecord("4", [repeatItem("diaper"), repeatItem("wipes")]),
      repeatRecord("5", [repeatItem("wipes"), repeatItem("diaper")]),
    ]);
    expect(patterns.map((pattern) => pattern.count)).toEqual([2, 1, 1, 1]);
    expect(patterns[0].latestRecordId).toBe("4");
    expect(patterns[0].items.map((item) => item.categoryId)).toEqual([
      "diaper",
      "wipes",
    ]);
  });

  it("次数相同时最近一次新的在前", () => {
    const patterns = buildMerchantRepeatPatterns([
      repeatRecord("1", [repeatItem("a")]),
      repeatRecord("2", [repeatItem("b")]),
      repeatRecord("3", [repeatItem("b")]),
      repeatRecord("4", [repeatItem("a")]),
    ]);
    expect(patterns.map((pattern) => pattern.latestRecordId)).toEqual([
      "1",
      "2",
    ]);
  });
});
