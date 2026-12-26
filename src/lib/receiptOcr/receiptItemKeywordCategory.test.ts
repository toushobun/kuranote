import { describe, expect, it } from "vitest";
import {
  guessReceiptItemCategory,
  normalizeReceiptItemText,
} from "./receiptItemKeywordCategory";

function category(
  id: string,
  name: string,
  iconName: string | null,
  parentId: string | null = "food",
) {
  return { id, name, iconName, parentId, type: "expense" as const };
}

// 新账本默认分类（节选）
const defaults = [
  category("food", "🍽️ 饮食", "dining", null),
  category("groceries", "🥬 做饭食材/调料", "groceries"),
  category("bento", "🍱 便当", "bento"),
  category("dining-out", "🍜 外食", "noodles"),
  category("fruit", "🍎 水果", "fruit"),
  category("snack", "🍿 零食", "snack"),
  category("drink", "🧃 饮料", "juice"),
  category("home", "🏠 住房", "home", null),
  category("daily", "🧴 日常用品", "toiletries", "home"),
  category("skincare", "🧴 护肤品", "toiletries", "clothes"),
  category("medicine", "💊 药费", "medicine", "medical"),
];

describe("normalizeReceiptItemText", () => {
  it("统一全半角、片假名、浊点，去掉长音和空白", () => {
    expect(normalizeReceiptItemText("ｶﾙﾋﾟｽ ウォーター")).toBe(
      normalizeReceiptItemText("かるびすうおた"),
    );
  });
});

describe("guessReceiptItemCategory", () => {
  it("KOHYO 小票的商品按关键词对应到默认分类", () => {
    const cases: [string, string | null][] = [
      ["PARMチョコレートバ", "snack"],
      ["ガリガリ君ソーダ", "snack"],
      ["ローストチキン(バル", "bento"],
      ["ミートオードプルM", "bento"],
      ["カルビス カルビスウォ", "drink"],
      ["有料レジ袋(大)", "daily"],
      ["かに甲羅グラタン", "bento"],
      ["きはだ切り落とし", "groceries"],
      ["春菊(きくな)", "groceries"],
      ["生菌スムージーきなこ", "drink"],
      ["ポイルロ (加熱", null],
    ];
    for (const [name, expected] of cases)
      expect([name, guessReceiptItemCategory(name, defaults)]).toEqual([
        name,
        expected,
      ]);
  });

  it("关键词越长越优先，一样长取靠后的", () => {
    expect(guessReceiptItemCategory("アイスコーヒー", defaults)).toBe("drink");
    expect(guessReceiptItemCategory("メロンパン", defaults)).toBe("groceries");
    expect(guessReceiptItemCategory("オレンジジュース", defaults)).toBe(
      "drink",
    );
  });

  it("同一图标有多个分类时取名称也对得上的", () => {
    expect(guessReceiptItemCategory("ティッシュ", defaults)).toBe("daily");
  });

  it("图标改过时按分类名找", () => {
    const renamed = [category("drink", "饮料", "default")];
    expect(guessReceiptItemCategory("緑茶", renamed)).toBe("drink");
  });

  it("小分类优先于同档的大分类", () => {
    const categories = [
      category("parent", "零食", null, null),
      category("child", "零食", null),
    ];
    expect(guessReceiptItemCategory("ポテトチップス", categories)).toBe(
      "child",
    );
  });

  it("命中的规则在账本里没有分类时，换下一条命中的规则", () => {
    const categories = [category("bento", "🍱 便当", "bento")];
    expect(guessReceiptItemCategory("フルーツサンド", categories)).toBe(
      "bento",
    );
  });

  it("不猜收入分类和系统分类", () => {
    const categories = [
      { ...category("income", "饮料", "juice"), type: "income" as const },
      {
        ...category("tax", "饮料", "juice"),
        systemKey: "consumption_tax" as const,
      },
    ];
    expect(guessReceiptItemCategory("緑茶", categories)).toBeNull();
  });

  it("没有关键词时返回 null", () => {
    expect(guessReceiptItemCategory("商品A", defaults)).toBeNull();
  });
});
