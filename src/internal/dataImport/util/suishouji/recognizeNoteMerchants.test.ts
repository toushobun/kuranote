import { describe, expect, it } from "vitest";

import type { SuishoujiIncomeExpenseRow } from "internal/dataImport/entity/suishouji";

import {
  recognizeNoteMerchants,
  splitSuishoujiNote,
} from "./recognizeNoteMerchants";

function row(
  values: Partial<SuishoujiIncomeExpenseRow>,
): SuishoujiIncomeExpenseRow {
  return {
    account: { currency: "JPY", name: "现金" },
    amount: "100",
    childCategoryName: "外食",
    dateText: "2026-12-01 12:00:00",
    merchant: "",
    note: "",
    origin: { rowNumber: 2, sheet: "支出" },
    parentCategoryName: "饮食",
    photos: [],
    project: "",
    type: "expense",
    ...values,
  };
}

describe("splitSuishoujiNote", () => {
  it.each([
    ["新天地，雪糕", "新天地", "雪糕"],
    ["拼多多,win11激活码", "拼多多", "win11激活码"],
    ["鹤桥商业街 猪蹄", "鹤桥商业街", "猪蹄"],
    ["肯德基", "肯德基", ""],
  ])("「%s」拆成商家「%s」与备注「%s」", (note, head, rest) => {
    expect(splitSuishoujiNote(note)).toEqual({ head, rest });
  });
});

describe("recognizeNoteMerchants", () => {
  it("区分商家栏、备注里的商家与没有商家", () => {
    const { sources } = recognizeNoteMerchants(
      [
        row({ merchant: "711" }),
        row({ note: "肯德基" }),
        row({ note: "ニトリ 桌子" }),
        row({ note: "新天地，雪糕" }),
        row({}),
      ],
      ["肯德基", "ニトリ"],
    );

    expect(sources).toEqual([
      { kind: "column", merchantName: "711" },
      { groupKey: "肯德基", kind: "note", restNote: "" },
      { groupKey: "ニトリ", kind: "note", restNote: "桌子" },
      { groupKey: "新天地", kind: "note", restNote: "雪糕" },
      { kind: "none" },
    ]);
  });

  it("与文件商家栏或认识的商家同名的为认识的商家，其余为可能是商家，按笔数排序", () => {
    const { groups } = recognizeNoteMerchants(
      [
        row({ merchant: "Lawson" }),
        row({ note: "lawson" }),
        row({ note: "新天地，雪糕" }),
        row({ note: "新天地 冰咖啡" }),
        row({ note: "滴滴" }),
      ],
      ["滴滴"],
    );

    expect(groups).toEqual([
      {
        example: { note: "新天地，雪糕", restNote: "雪糕" },
        key: "新天地",
        known: false,
        merchantName: "新天地",
        rowCount: 2,
      },
      {
        example: { note: "lawson", restNote: "" },
        key: "lawson",
        known: true,
        merchantName: "Lawson",
        rowCount: 1,
      },
      {
        example: { note: "滴滴", restNote: "" },
        key: "滴滴",
        known: true,
        merchantName: "滴滴",
        rowCount: 1,
      },
    ]);
  });

  it("整句与认识的商家同名时不拆分", () => {
    const { sources } = recognizeNoteMerchants(
      [row({ note: "Seven Eleven" })],
      ["Seven Eleven"],
    );

    expect(sources).toEqual([
      { groupKey: "seven eleven", kind: "note", restNote: "" },
    ]);
  });

  it("明显不像商家的备注不列为可能是商家，按没有商家处理", () => {
    const { groups, sources } = recognizeNoteMerchants(
      [
        row({ note: "山竹" }),
        row({ note: "李佳璐" }),
        row({ note: "235*2" }),
        row({ note: "打车 100泰铢" }),
        row({ note: "海鲜市场" }),
      ],
      [],
    );

    expect(sources.map((source) => source.kind)).toEqual([
      "none",
      "none",
      "none",
      "none",
      "note",
    ]);
    expect(groups.map((group) => group.merchantName)).toEqual(["海鲜市场"]);
  });
});
