import { describe, expect, it } from "vitest";

import type { SuishoujiImportDecisions } from "internal/dataImport/entity/suishouji";
import { buildSuishoujiXlsx } from "test/mocks/suishouji";

import {
  analyzeSuishoujiImport,
  buildSuishoujiImportTables,
  listSuishoujiAccounts,
  suishoujiAccountKey,
  suishoujiCategoryName,
  suishoujiOriginKey,
} from "./buildSuishoujiImportTables";
import { parseSuishoujiWorkbook } from "./parseSuishoujiWorkbook";
import { recognizeNoteMerchants } from "./recognizeNoteMerchants";

async function load(sheets: Parameters<typeof buildSuishoujiXlsx>[0]) {
  const parsed = await parseSuishoujiWorkbook(await buildSuishoujiXlsx(sheets));
  if (!parsed.ok) throw new Error(parsed.message);
  const { sources } = recognizeNoteMerchants(parsed.workbook.incomeExpenses, [
    "肯德基",
  ]);
  return { sources, workbook: parsed.workbook };
}

function decisions(
  values: Partial<SuishoujiImportDecisions> = {},
): SuishoujiImportDecisions {
  return {
    acceptedNoteMerchants: new Map(),
    accountTypes: new Map(),
    includePhotos: true,
    mergedMerchantNames: new Map(),
    projectToNote: false,
    transferTargetAmounts: new Map(),
    ...values,
  };
}

describe("suishoujiCategoryName", () => {
  it("与系统分类同名的分类加上「（随手记）」", () => {
    expect(suishoujiCategoryName("退款")).toBe("退款（随手记）");
    expect(suishoujiCategoryName("外食")).toBe("外食");
  });
});

describe("listSuishoujiAccounts", () => {
  it("按首次出现列出账户（名称 + 币种）并猜类型", async () => {
    const { workbook } = await load({
      支出: [{ 支出账户: "日元现金" }, { 支出账户: "日元现金" }],
      转账: [{ 转出账户: "日元现金", 转入账户: "📘 Debit" }],
      负债变更: [{ 账户1: "📒 JCB" }],
    });

    expect(
      listSuishoujiAccounts(workbook).map(({ guessedType, name }) => [
        name,
        guessedType,
      ]),
    ).toEqual([
      ["日元现金", "cash"],
      ["📘 Debit", "bank"],
      ["📒 JCB", "credit_card"],
    ]);
  });
});

describe("buildSuishoujiImportTables", () => {
  it("商家来自商家栏或采用的备注商家，没采用的备注原样保留", async () => {
    const { sources, workbook } = await load({
      支出: [
        { 商家: "711", 备注: "午饭" },
        { 备注: "肯德基" },
        { 备注: "新天地，雪糕" },
        { 备注: "拉面，大碗" },
        {},
      ],
    });

    const { tables } = buildSuishoujiImportTables(
      workbook,
      sources,
      decisions({
        acceptedNoteMerchants: new Map([
          ["肯德基", "肯德基"],
          ["新天地", "新天地商场"],
        ]),
      }),
    );

    const header = tables[0]!.headerRow;
    const pick = (cells: string[], column: string) =>
      cells[header.indexOf(column)];
    expect(
      tables[0]!.rows.map(({ cells }) => [
        pick(cells, "商家"),
        pick(cells, "备注"),
      ]),
    ).toEqual([
      ["711", "午饭"],
      ["肯德基", ""],
      ["新天地商场", "雪糕"],
      ["", "拉面，大碗"],
      ["", ""],
    ]);
  });

  it("勾选合并的写法相近商家改用合并后的名称", async () => {
    const { sources, workbook } = await load({
      支出: [{ 商家: "西松屋1" }, { 商家: "西松屋" }, { 商家: "西友" }],
    });

    const { tables } = buildSuishoujiImportTables(
      workbook,
      sources,
      decisions({
        mergedMerchantNames: new Map([
          ["西松屋1", "西松屋"],
          ["西松屋", "西松屋"],
        ]),
      }),
    );

    const merchantColumn = tables[0]!.headerRow.indexOf("商家");
    expect(tables[0]!.rows.map(({ cells }) => cells[merchantColumn])).toEqual([
      "西松屋",
      "西松屋",
      "西友",
    ]);
  });

  it("记录原表位置；转账商家写进备注；账户类型用用户的选择", async () => {
    const { sources, workbook } = await load({
      支出: [{}],
      转账: [
        { 转出账户: "现金", 转入账户: "银行卡", 商家: "ATM", 备注: "取钱" },
      ],
      负债变更: [{ 账户1: "现金" }],
    });

    const { origins, tables } = buildSuishoujiImportTables(
      workbook,
      sources,
      decisions({
        accountTypes: new Map([
          [suishoujiAccountKey({ currency: "JPY", name: "现金" }), "other"],
        ]),
      }),
    );

    expect(tables.map((table) => table.sourceName)).toEqual([
      "收支",
      "转账",
      "余额变更",
    ]);
    const transfer = tables[1]!;
    expect(transfer.rows[0]!.cells).toContain("ATM 取钱");
    expect(transfer.rows[0]!.cells).toContain("其他");
    expect(origins.get(suishoujiOriginKey("balanceAdjustment", 2))).toEqual({
      rowNumber: 2,
      sheet: "负债变更",
    });
  });

  it("选择不导入照片时不带照片列", async () => {
    const { sources, workbook } = await load({ 支出: [{ photos: 2 }] });

    const withPhotos = buildSuishoujiImportTables(
      workbook,
      sources,
      decisions(),
    );
    const withoutPhotos = buildSuishoujiImportTables(
      workbook,
      sources,
      decisions({ includePhotos: false }),
    );

    expect(withPhotos.tables[0]!.headerRow).toContain("照片2");
    expect(withPhotos.tables[0]!.photos).toHaveLength(2);
    expect(withoutPhotos.tables[0]!.headerRow).not.toContain("照片1");
    expect(withoutPhotos.tables[0]!.photos).toBeUndefined();
  });
});

describe("负债变更与项目", () => {
  it("负债变更反号导入，余额变更原样导入", async () => {
    const { sources, workbook } = await load({
      余额变更: [{ 金额: -485.51 }],
      负债变更: [{ 金额: 343675 }, { 金额: -21000 }, { 金额: 0 }],
    });

    const { tables } = buildSuishoujiImportTables(
      workbook,
      sources,
      decisions(),
    );

    const header = tables[0]!.headerRow;
    expect(
      tables[0]!.rows.map(({ cells }) => cells[header.indexOf("金额")]),
    ).toEqual(["-485.51", "-343675", "21000", "0"]);
  });

  it("「项目」按选择写进备注或不导入", async () => {
    const { sources, workbook } = await load({
      支出: [{ 商家: "711", 备注: "午饭", 项目: "旅行" }],
      转账: [{ 项目: "旅行" }],
      余额变更: [{ 项目: "旅行" }],
    });
    const notes = (projectToNote: boolean) =>
      buildSuishoujiImportTables(
        workbook,
        sources,
        decisions({ projectToNote }),
      ).tables.map((table) => {
        const column = table.headerRow.indexOf("备注");
        return table.rows[0]!.cells[column];
      });

    expect(notes(true)).toEqual([
      "午饭 项目：旅行",
      "项目：旅行",
      "项目：旅行",
    ]);
    expect(notes(false)).toEqual(["午饭", "", ""]);
  });
});

describe("跨币种转账", () => {
  it("带上到账金额，没填时校验报缺少到账金额", async () => {
    const { sources, workbook } = await load({
      支出: [{ 支出账户: "微信", 账户币种: "CNY" }],
      转账: [
        { 转出账户: "现金", 转入账户: "银行卡" },
        { 转出账户: "现金", 转入账户: "微信", 金额: 64900 },
      ],
    });

    const filled = analyzeSuishoujiImport(
      workbook,
      sources,
      decisions({ transferTargetAmounts: new Map([[3, "3020.15"]]) }),
    );
    const empty = analyzeSuishoujiImport(workbook, sources, decisions());

    expect(filled.result.ok).toBe(true);
    expect(filled.units[2]).toMatchObject({
      kind: "transfer",
      row: { amount: 64900, targetAmount: 3020.15 },
    });
    expect(empty.result.ok).toBe(false);
    expect(empty.result.ok ? [] : empty.result.issues).toMatchObject([
      { column: "到账金额", rowNumber: 3, sheet: "transfer" },
    ]);
  });
});

describe("analyzeSuishoujiImport", () => {
  it("转换后通过现有校验，产出执行单元与照片", async () => {
    const { sources, workbook } = await load({
      支出: [{ 商家: "711", photos: 1 }, {}],
      收入: [{ 一级分类: "其他收入", 二级分类: "退款" }],
      余额变更: [{}],
    });

    const analysis = analyzeSuishoujiImport(workbook, sources, decisions());

    expect(analysis.result.ok).toBe(true);
    expect(analysis.units).toHaveLength(4);
    expect(analysis.photosByRow?.get(2)).toHaveLength(1);
  });
});
