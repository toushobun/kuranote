// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  itemNameSimilarity,
  resolveReceiptItemCategories,
} from "./receiptItemCategories";

describe("itemNameSimilarity", () => {
  it("OCR 认错一两个字、括号空格不同仍算相近", () => {
    expect(
      itemNameSimilarity("ローストチキン(バル", "ローストチキン( ジル"),
    ).toBeGreaterThanOrEqual(0.6);
    expect(itemNameSimilarity("春菊(きくな)", "春菊（きくな）")).toBe(1);
  });
  it("不同商品不算相近", () => {
    expect(itemNameSimilarity("ガリガリ君ソーダ", "牛すき焼き重")).toBeLessThan(
      0.6,
    );
  });
});

describe("resolveReceiptItemCategories", () => {
  it("完全相同优先，其次商家明细里最相近的，商家最常用分类兜底", () => {
    expect(
      resolveReceiptItemCategories(
        ["お弁当", "ローストチキン(バル", "ガリガリ君ソーダ"],
        [{ note: "お弁当", categoryId: "lunch" }],
        [
          { note: "ローストチキン( ジル", categoryId: "meat" },
          { note: null, categoryId: "food" },
          { note: "春菊", categoryId: "food" },
        ],
      ),
    ).toEqual({
      categories: [
        { note: "お弁当", categoryId: "lunch" },
        { note: "ローストチキン(バル", categoryId: "meat" },
      ],
      merchantCategoryId: "food",
    });
  });
  it("商家没有记录时没有兜底分类", () => {
    expect(resolveReceiptItemCategories(["お茶"], [], [])).toEqual({
      categories: [],
      merchantCategoryId: null,
    });
  });
});
