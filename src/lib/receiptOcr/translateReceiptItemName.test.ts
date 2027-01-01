import { describe, expect, it } from "vitest";

import { translateReceiptItemName } from "./translateReceiptItemName";

describe("translateReceiptItemName（#1464）", () => {
  it.each([
    ["牛乳", "牛奶"],
    ["国産豚バラ切り落とし", "国产猪五花边角切片"],
    ["ｷｬﾍﾞﾂ", "卷心菜"],
    ["春菊(きくな)", "茼蒿"],
    ["トマト 3個入", "番茄 3个装"],
    ["アサヒスーパードライ", "朝日超爽"],
    ["鶏もも肉", "鸡腿肉"],
    ["わさびなし", "芥末无"],
  ])("%s → %s", (name, expected) => {
    expect(translateReceiptItemName(name)).toBe(expected);
  });

  it("两个假名以内的词只在词界处替换", () => {
    // 「いか」「たい」不是独立的词时不替换。
    expect(translateReceiptItemName("たいやき")).toBe("鲷鱼烧");
    expect(translateReceiptItemName("ごはん")).toBe("米饭");
    expect(translateReceiptItemName("ちくわいか")).toBe("竹轮鱿鱼");
    expect(translateReceiptItemName("みたいな")).toBe("");
  });

  it("有查不到的词时只写认出的商品词，不写半中半日", () => {
    expect(translateReceiptItemName("ほにゃらら豚肉ほにゃ")).toBe("猪肉");
    expect(translateReceiptItemName("ほにゃらら焼酎")).toBe("烧酒");
    expect(translateReceiptItemName("ほにゃらマーガリン")).toBe("人造黄油");
    // 产地、规格这类修饰词不单独写。
    expect(translateReceiptItemName("国産ナントカ 3個入")).toBe("");
    expect(translateReceiptItemName("S8B本生本 ス 439")).toBe("");
  });

  it("只有数字、英文、符号时原样保留", () => {
    expect(translateReceiptItemName("ABC-123")).toBe("ABC-123");
  });

  it("7-Eleven 的葡萄干黄油卷（OCR 把「入り」认成片假名时也算）", () => {
    expect(translateReceiptItemName("7Pマーガリン入りレーズンバター4コ")).toBe(
      "葡萄干黄油卷",
    );
    expect(translateReceiptItemName("7Pマーカリンイリレースンハター4」")).toBe(
      "葡萄干黄油卷",
    );
  });

  it("7-Eleven 2026-12-28 小票：YG=酸奶、牛奶糖、不写塑料瓶、「一」认成长音也能对上", () => {
    expect(translateReceiptItemName("明治ブルガリアYGジューシーBB")).toBe(
      "明治酸奶",
    );
    expect(
      translateReceiptItemName("ダイセン シロバラキャンディー ミルク"),
    ).toBe("牛奶糖");
    expect(translateReceiptItemName("コカ・コーラペットボトル1.5L")).toBe(
      "可口可乐1.5L",
    );
    expect(translateReceiptItemName("キリンー番搾り缶350ml")).toBe(
      "麒麟一番榨啤酒罐装350ml",
    );
  });

  it("LIFE 2026-12-29 小票：厂家名和商品分开，牛奶面包卷不当牛奶", () => {
    expect(translateReceiptItemName("パルテノプレーン２８０")).toBe("希腊酸奶");
    expect(translateReceiptItemName("パスコ　牛乳ロール　４コ")).toBe(
      "Pasco牛奶面包卷",
    );
    expect(translateReceiptItemName("ロッテカスタードケーキ６")).toBe(
      "乐天卡仕达蛋糕",
    );
    expect(translateReceiptItemName("森永チョイス")).toBe("黄油饼干");
    expect(translateReceiptItemName("明治ブルガリアフローズン")).toBe(
      "明治冷冻酸奶",
    );
    expect(translateReceiptItemName("オハヨージャージーカフェ")).toBe(
      "OHAYO咖啡牛奶",
    );
    expect(translateReceiptItemName("トマト")).toBe("番茄");
  });

  it("只认出厂家名时不写备注", () => {
    expect(translateReceiptItemName("森永チョス")).toBe("");
    expect(translateReceiptItemName("森永")).toBe("");
    expect(translateReceiptItemName("カルビー 120g")).toBe("");
    expect(translateReceiptItemName("明治ホゲホゲ")).toBe("");
  });

  it("OCR 认丢一个字的长商品词也能对上", () => {
    expect(translateReceiptItemName("ロテカスタードケー6")).toBe("卡仕达蛋糕");
    // 8 个字以上的长词认丢两个字也算
    expect(translateReceiptItemName("明治ルガリアフローン")).toBe(
      "明治冷冻酸奶",
    );
    expect(translateReceiptItemName("パルテプレーン280")).toBe("希腊酸奶");
    // 5 个字的词去掉头尾容易变成别的词，不算
    expect(translateReceiptItemName("フライドポテト")).toBe("薯条");
  });

  it("7-Eleven 2026-12-30 小票：「丼」认成「井」、购物袋尺寸写法", () => {
    expect(translateReceiptItemName("ロ一スかつ井")).toBe("里脊猪排盖饭");
    expect(translateReceiptItemName("炙り鶏の親子井")).toBe("炙烤鸡亲子盖饭");
    expect(translateReceiptItemName("バ30ジ袋 弁当1枚")).toBe("购物袋");
    expect(translateReceiptItemName("ゴミ袋 大1枚")).toBe("垃圾袋");
    expect(translateReceiptItemName("井村屋あずきバー")).toBe("冰棒");
  });

  it("各种盖饭", () => {
    expect(translateReceiptItemName("豚丼")).toBe("猪肉盖饭");
    expect(translateReceiptItemName("うな丼")).toBe("鳗鱼饭");
    expect(translateReceiptItemName("鶏そぼろ丼")).toBe("鸡肉松盖饭");
    expect(translateReceiptItemName("ローストビーフ丼")).toBe("烤牛肉盖饭");
  });
});
