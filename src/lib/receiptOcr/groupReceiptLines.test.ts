import { describe, expect, it } from "vitest";

import { groupReceiptLines } from "./groupReceiptLines";

const box = (text: string, x: number, y: number, width = 80) => ({
  text,
  box: { x, y, width, height: 20 },
});

describe("groupReceiptLines", () => {
  it("小票拍歪（右边的金额比左边商品名高半行多）时也按行配对", () => {
    // 行距 24px，右边比左边高 14px：只按高度分组会把金额配到上一行。
    const items = [
      box("マーガリン", 0, 100),
      box("*168", 300, 86),
      box("チョコパイ", 0, 124),
      box("*178", 300, 110),
      box("ポークフランク", 0, 148),
      box("*198", 300, 134),
    ];
    expect(groupReceiptLines(items)).toBe(
      ["マーガリン *168", "チョコパイ *178", "ポークフランク *198"].join("\n"),
    );
  });

  it("没拍歪时照常分行，同一行左→右，空文字去掉", () => {
    expect(
      groupReceiptLines([
        box("合計", 0, 50),
        box("¥1,199", 200, 52),
        box(" ", 100, 50),
        box("店名", 0, 10),
      ]),
    ).toBe("店名\n合計 ¥1,199");
    expect(groupReceiptLines([])).toBe("");
  });
});
