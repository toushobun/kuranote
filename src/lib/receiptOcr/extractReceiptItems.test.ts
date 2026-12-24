import { describe, expect, it } from "vitest";

import { extractReceiptItems } from "./extractReceiptItems";

describe("extractReceiptItems", () => {
  it("外税小票：数量行不重复计，税额按比例摊进明细后等于合计", () => {
    const text = [
      "KOHYO",
      "2026/12/23(火) 11:48",
      "有料レジ袋(小) 5※",
      "牛すき焼き重 598※",
      "オムライス弁当 498※",
      "チョコチップメロン 196※",
      "(2個 ×単98)",
      "小計 ¥1,297",
      "外税8% ¥103",
      "合計 ¥1,400",
    ].join("\n");
    const { items, matchesTotal } = extractReceiptItems(text, 1400);
    expect(matchesTotal).toBe(true);
    expect(items.map((item) => item.name)).toEqual([
      "有料レジ袋(小)",
      "牛すき焼き重",
      "オムライス弁当",
      "チョコチップメロン",
    ]);
    expect(items.reduce((sum, item) => sum + item.amount, 0)).toBe(1400);
    expect(items.map((item) => item.amount)).toEqual([5, 645, 538, 212]);
  });

  it("内税小票：明细加起来等于合计，去掉税率记号和商品码", () => {
    const text = [
      "2026年 2月27日(金) 19:03",
      "銀イオン抗菌スポンジ 4956810226115",
      "★水切りネット 4986614226578",
      "外 ¥100",
      "外 ¥100",
      "小 計 ¥200",
      "合計 ¥200",
    ].join("\n");
    const { items, matchesTotal } = extractReceiptItems(text, 200);
    expect(matchesTotal).toBe(true);
    expect(items).toEqual([
      { name: "銀イオン抗菌スポンジ", amount: 100 },
      { name: "★水切りネット", amount: 100 },
    ]);
  });

  it("名称单独一行、金额在数量行末尾", () => {
    const text = [
      "2026年02月23日(月) 17:29",
      "外レジ袋(大)",
      "3コ × 単5 ¥15",
      "豚肉バラスライス ¥1,242",
      "合計 ¥1,257",
    ].join("\n");
    expect(extractReceiptItems(text, 1257)).toEqual({
      items: [
        { name: "レジ袋(大)", amount: 15 },
        { name: "豚肉バラスライス", amount: 1242 },
      ],
      matchesTotal: true,
    });
  });

  it("折扣并进商品：同一行或单独的割引行", () => {
    const text = [
      "2026/10/28 16:49",
      "一1 シューケット6 割引1 20% 198 -40",
      "牛バラ切り落とし ¥1,306",
      "割引 -131",
      "合計 ¥1,333",
    ].join("\n");
    const { items, matchesTotal } = extractReceiptItems(text, 1333);
    expect(items).toEqual([
      { name: "シューケット6 割引1 20%", amount: 158 },
      { name: "牛バラ切り落とし", amount: 1175 },
    ]);
    expect(matchesTotal).toBe(true);
  });

  it("明细对不上合计或没有合计时 matchesTotal 为 false", () => {
    const text = ["2026/10/28 16:49", "パン ¥150", "合計 ¥3,326"].join("\n");
    expect(extractReceiptItems(text, 3326).matchesTotal).toBe(false);
    expect(extractReceiptItems(text, null).matchesTotal).toBe(false);
  });

  it("没有明细时返回空", () => {
    expect(extractReceiptItems("合計 ¥100", 100)).toEqual({
      items: [],
      matchesTotal: false,
    });
  });
});
