// @vitest-environment node

import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import {
  analyzeImportFile,
  type ImportExecutionUnit,
} from "internal/dataImport";
import {
  makeBalanceAdjustmentUnit,
  makeImportPayment,
  makeIncomeExpenseUnit,
  makeTransferUnit,
} from "test/mocks/dataImport";

import { buildFailedImportRowsWorkbook } from "./importFailedRowsWorkbook";

function incomeExpenseItems(unit: ImportExecutionUnit) {
  if (unit.kind !== "incomeExpense") throw new Error("not incomeExpense");
  return unit.group.items;
}

/** 两条明细的账单，付款分两个账户。 */
const splitGroup: ImportExecutionUnit = {
  group: {
    items: [
      {
        ...incomeExpenseItems(makeIncomeExpenseUnit())[0],
        billRef: "A",
        payments: [
          makeImportPayment({ amount: "1000" }),
          makeImportPayment({
            accountHolder: "小明",
            accountName: "银行卡",
            accountType: "bank",
            amount: "500",
          }),
        ],
        rowNumber: 7,
      },
      {
        ...incomeExpenseItems(makeIncomeExpenseUnit())[0],
        amount: 300,
        billRef: "A",
        childCategoryName: "纸巾",
        parentCategoryName: "日用",
        payments: [
          makeImportPayment({ amount: "1000" }),
          makeImportPayment({
            accountHolder: "小明",
            accountName: "银行卡",
            accountType: "bank",
            amount: "500",
          }),
        ],
        rowNumber: 8,
      },
    ],
    rowNumbers: [7, 8],
  },
  kind: "incomeExpense",
};

const rows = [
  {
    reason: "找不到分类「宠物›猫粮」。",
    unit: makeIncomeExpenseUnit({ note: "午饭", rowNumber: 3 }),
  },
  { reason: "账户已归档。", unit: splitGroup },
  {
    reason: "账户已归档。",
    unit: makeTransferUnit({
      feeAmount: null,
      rowNumber: 4,
      targetAmount: 46.5,
      toAccountCurrency: "CNY",
    }),
  },
  {
    reason: "数据库超时。",
    unit: makeBalanceAdjustmentUnit({ amount: -25, rowNumber: 5 }),
  },
];

async function reimport(buffer: ArrayBuffer) {
  return analyzeImportFile(new File([buffer], "failed.xlsx"));
}

describe("buildFailedImportRowsWorkbook", () => {
  it("失败的行按导入格式写回，带失败原因，导入这份文件得到同样的内容", async () => {
    const buffer = await buildFailedImportRowsWorkbook(rows);

    const { result, units } = await reimport(buffer);
    expect(result.ok).toBe(true);
    const withoutRowNumbers = (unit: ImportExecutionUnit) =>
      JSON.parse(
        JSON.stringify(unit, (key, value) =>
          key === "rowNumber" || key === "rowNumbers" || key === "billRef"
            ? undefined
            : value,
        ),
      );
    expect(units.map(withoutRowNumbers)).toEqual(
      rows.map(({ unit }) => withoutRowNumbers(unit)),
    );

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const incomeExpense = workbook.getWorksheet("收支")!;
    const header = incomeExpense.getRow(1).values as string[];
    const reasonColumn = header.indexOf("失败原因");
    expect(incomeExpense.getRow(2).getCell(reasonColumn).value).toBe(
      "找不到分类「宠物›猫粮」。",
    );
    expect(incomeExpense.getRow(3).getCell(reasonColumn).value).toBe(
      "账户已归档。",
    );
    expect(incomeExpense.getRow(4).getCell(reasonColumn).value).toBe("");
  });

  it("退款的原支出也失败时指向新文件里的行，否则留空", async () => {
    const expense = makeIncomeExpenseUnit({
      isLinkTarget: true,
      rowNumber: 10,
    });
    const refund = (originalExpenseRow: number, rowNumber: number) =>
      makeIncomeExpenseUnit({
        childCategoryName: "退款",
        originalExpenseRow,
        parentCategoryName: "特殊收入",
        rowNumber,
        transactionType: "income",
      });

    const buffer = await buildFailedImportRowsWorkbook([
      { reason: "x", unit: expense },
      { reason: "x", unit: refund(10, 11) },
      { reason: "x", unit: refund(99, 12) },
    ]);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("收支")!;
    const header = sheet.getRow(1).values as string[];
    const column = header.indexOf("原支出行");
    expect(sheet.getRow(3).getCell(column).value).toBe(2);
    expect(sheet.getRow(4).getCell(column).value).toBe("");
  });
});
