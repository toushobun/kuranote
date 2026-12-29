import { describe, expect, it } from "vitest";

import { normalizeReceiptItemText } from "lib/receiptOcr/receiptItemKeywordCategory";

import { receiptItemBrands, receiptProductTerms } from "./receiptProductTerms";

describe("receiptProductTerms", () => {
  it("同一个写法只出现在一组商品里（否则备注和分类会随顺序变）", () => {
    const owners = new Map<string, string[]>();
    for (const { zh, names } of receiptProductTerms)
      for (const name of names) {
        const key = normalizeReceiptItemText(name);
        owners.set(key, [...(owners.get(key) ?? []), `${zh}:${name}`]);
      }
    const duplicated = [...owners.values()].filter(
      (list) => new Set(list.map((item) => item.split(":")[0])).size > 1,
    );
    expect(duplicated).toEqual([]);
  });

  it("每组商品都有写法，厂家名不和商品写法重名", () => {
    expect(receiptProductTerms.filter(({ names }) => !names.length)).toEqual(
      [],
    );
    const products = new Set(
      receiptProductTerms.flatMap(({ names }) =>
        names.map(normalizeReceiptItemText),
      ),
    );
    expect(
      receiptItemBrands.filter(([ja]) =>
        products.has(normalizeReceiptItemText(ja)),
      ),
    ).toEqual([]);
  });
});
