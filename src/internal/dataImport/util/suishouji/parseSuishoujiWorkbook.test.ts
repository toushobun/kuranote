import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import { suishoujiFileErrorMessages } from "internal/dataImport/errors";
import { buildSuishoujiXlsx } from "test/mocks/suishouji";

import {
  isSuishoujiCrossCurrencyTransfer,
  parseSuishoujiWorkbook,
} from "./parseSuishoujiWorkbook";

async function parseOk(sheets: Parameters<typeof buildSuishoujiXlsx>[0]) {
  const result = await parseSuishoujiWorkbook(await buildSuishoujiXlsx(sheets));
  if (!result.ok) throw new Error(result.message);
  return result.workbook;
}

describe("parseSuishoujiWorkbook", () => {
  it("读取支出、收入、转账、余额变更与负债变更", async () => {
    const workbook = await parseOk({
      支出: [{ 商家: "711", 备注: "午饭", 金额: 1348 }],
      收入: [{ 收入账户: "📘 Debit", 金额: 168788 }],
      转账: [{ 转出账户: "📘 Debit", 转入账户: "🚙 ICOCA", 商家: "车站" }],
      余额变更: [{ 账户1: "🔵 微信", 账户币种: "CNY", 金额: -485.51 }],
      负债变更: [{ 账户1: "📒 JCB", 金额: -343675 }],
    });

    expect(workbook.incomeExpenses).toMatchObject([
      {
        account: { currency: "JPY", name: "现金" },
        amount: "1348",
        merchant: "711",
        note: "午饭",
        origin: { rowNumber: 2, sheet: "支出" },
        type: "expense",
      },
      { account: { name: "📘 Debit" }, type: "income" },
    ]);
    expect(workbook.transfers).toMatchObject([
      { fromAccount: { name: "📘 Debit" }, merchant: "车站" },
    ]);
    expect(workbook.adjustments).toMatchObject([
      { account: { currency: "CNY", name: "🔵 微信" }, amount: "-485.51" },
      { amount: "-343675", origin: { sheet: "负债变更" } },
    ]);
  });

  it("读取「项目」，「成员」有内容时标记出来", async () => {
    const plain = await parseOk({ 支出: [{}] });
    const filled = await parseOk({ 支出: [{ 成员: "🔵鄧", 项目: "旅行" }] });

    expect(plain.hasMemberColumn).toBe(false);
    expect(plain.incomeExpenses[0]!.project).toBe("");
    expect(filled.hasMemberColumn).toBe(true);
    expect(filled.incomeExpenses[0]!.project).toBe("旅行");
  });

  it("读取贴在「图片N」格子里的照片，转账照片只计数", async () => {
    const workbook = await parseOk({
      支出: [{ photos: 2 }, {}],
      转账: [{ photos: 1 }],
    });

    expect(
      workbook.incomeExpenses.map((row) =>
        row.photos.map((photo) => photo.columnName),
      ),
    ).toEqual([["图片1", "图片2"], []]);
    expect(workbook.transferPhotoCount).toBe(1);
  });

  it("转账两端用账户自己的币种，区分跨币种转账", async () => {
    const workbook = await parseOk({
      支出: [{ 支出账户: "微信", 账户币种: "CNY" }],
      转账: [
        { 转出账户: "现金", 转入账户: "银行卡" },
        { 转出账户: "现金", 转入账户: "微信" },
      ],
    });

    expect(workbook.transfers.map(isSuishoujiCrossCurrencyTransfer)).toEqual([
      false,
      true,
    ]);
    expect(workbook.transfers[1]).toMatchObject({
      fromAccount: { currency: "JPY" },
      origin: { rowNumber: 3 },
      toAccount: { currency: "CNY", name: "微信" },
    });
  });

  it("缺少必需列时报错", async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.addWorksheet("支出").addRow(["交易类型", "日期", "金额"]);
    const result = await parseSuishoujiWorkbook(
      (await workbook.xlsx.writeBuffer()) as unknown as ArrayBuffer,
    );

    expect(result).toEqual({
      message: suishoujiFileErrorMessages.missingColumns("支出", [
        "一级分类",
        "二级分类",
        "支出账户",
        "账户币种",
        "商家",
        "备注",
      ]),
      ok: false,
    });
  });

  it("不是随手记导出的文件时报错", async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.addWorksheet("收支").addRow(["日期", "金额"]);
    const result = await parseSuishoujiWorkbook(
      (await workbook.xlsx.writeBuffer()) as unknown as ArrayBuffer,
    );

    expect(result).toEqual({
      message: suishoujiFileErrorMessages.notSuishoujiFile,
      ok: false,
    });
  });

  it("读不了的文件报错", async () => {
    const result = await parseSuishoujiWorkbook(
      new TextEncoder().encode("not xlsx").buffer as ArrayBuffer,
    );

    expect(result).toEqual({
      message: suishoujiFileErrorMessages.fileUnreadable,
      ok: false,
    });
  });
});
