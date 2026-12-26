import { describe, expect, it } from "vitest";

import { extractReceiptItems } from "./extractReceiptItems";

describe("extractReceiptItems", () => {
  it("外税小票：数量行不重复计，合计多出的部分算税费", () => {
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
    const { items, tax, matchesTotal } = extractReceiptItems(text, 1400);
    expect(matchesTotal).toBe(true);
    expect(tax).toBe(103);
    expect(items.map((item) => item.name)).toEqual([
      "有料レジ袋(小)",
      "牛すき焼き重",
      "オムライス弁当",
      "チョコチップメロン",
    ]);
    expect(items.map((item) => item.amount)).toEqual([5, 598, 498, 196]);
    expect(items[3].quantity).toBe(2);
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
        { name: "レジ袋(大)", amount: 15, quantity: 3 },
        { name: "豚肉バラスライス", amount: 1242 },
      ],
      tax: 0,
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
      { name: "シューケット6", amount: 158 },
      { name: "牛バラ切り落とし", amount: 1175 },
    ]);
    expect(matchesTotal).toBe(true);
  });

  it("明细对不上合计或没有合计时 matchesTotal 为 false", () => {
    const text = ["2026/10/28 16:49", "パン ¥150", "合計 ¥3,326"].join("\n");
    expect(extractReceiptItems(text, 3326).matchesTotal).toBe(false);
    expect(extractReceiptItems(text, null).matchesTotal).toBe(false);
  });

  it("去掉行首的税率数字和商品码", () => {
    const text = [
      "2026年12月24日 11:23",
      "8 0010じゃが芋 ¥280",
      "80290福島県産天のつ ¥1,888",
      "合計 ¥2,168",
    ].join("\n");
    expect(extractReceiptItems(text, 2168).items).toEqual([
      { name: "じゃが芋", amount: 280 },
      { name: "福島県産天のつ", amount: 1888 },
    ]);
  });

  it("没有明细时返回空", () => {
    expect(extractReceiptItems("合計 ¥100", 100)).toEqual({
      items: [],
      tax: 0,
      matchesTotal: false,
    });
  });

  it("折扣被认到下一条商品前面、单独一个负数、金额紧贴文字时也能对上合计", () => {
    const text = [
      "0171 2026/12/25（金） 12:16",
      "PARMチョコレートバ 498",
      "有料レジ袋(大) 7",
      "かに甲羅グラタン 598",
      "割引",
      "きはた切り落とし 20%",
      "-120",
      "398",
      "牡蛎グラタン3個入 割引1 20% -80 598",
      "割引1",
      "彩り香味野菜で味わうサ 20% -120 234",
      "ポイルロプ (加熟1,580",
      "割引1",
      "春菊(きくな） 20% -316 198",
      "小 計 ￥3,475",
      "外税 8% ￥278",
      "合計 ￥3,753",
    ].join("\n");
    const { items, tax, matchesTotal } = extractReceiptItems(text, 3753);
    expect(items).toEqual([
      { name: "PARMチョコレートバ", amount: 498 },
      { name: "有料レジ袋(大)", amount: 7 },
      { name: "かに甲羅グラタン", amount: 478 },
      { name: "きはた切り落とし", amount: 318 },
      { name: "牡蛎グラタン3個入", amount: 478 },
      { name: "彩り香味野菜で味わうサ", amount: 234 },
      { name: "ポイルロプ (加熟", amount: 1264 },
      { name: "春菊(きくな)", amount: 198 },
    ]);
    expect(tax).toBe(278);
    expect(matchesTotal).toBe(true);
  });

  it("7-Eleven 小票：值引额并进上一件，外税两档合起来记税费", () => {
    const text = [
      "2026年12月26日（土）20:14 责138",
      "7Pマーカリンイリレースンハター4コ *168",
      "7P于 3個入 *178",
      "粗挽きホクンマート *198",
      "本生本び 43g *188",
      "值引額 -30",
      "7p低脂肪牛乳, 1000ml *198",
      "アサヒSD生シ ッ缶 340m1 207",
      "（商品代金 ￥1,137)",
      "（值引合計 -30)",
      "税率8%対象 -30",
      "小 計（税抜8%） ￥900",
      "消费税等（8%） ￥72",
      "小 計（税抜10%） ¥207",
      "消费税等（10%） ￥20",
      "合計十 ￥1,199",
    ].join("\n");
    const { items, tax, matchesTotal } = extractReceiptItems(text, 1199);
    expect(items.map((item) => item.amount)).toEqual([
      168, 178, 198, 158, 198, 207,
    ]);
    expect(tax).toBe(92);
    expect(matchesTotal).toBe(true);
  });

  it("金额后面拼进来的英文装饰字去掉", () => {
    const text = [
      "2026年12月11日（金）12:09",
      "クリーミー海老ドリア *460 7-Elever",
      "レジ袋 弁当1枚 3 Christnas",
      "合計 ￥463",
    ].join("\n");
    const { items, matchesTotal } = extractReceiptItems(text, 463);
    expect(items.map((item) => item.amount)).toEqual([460, 3]);
    expect(matchesTotal).toBe(true);
  });
});
