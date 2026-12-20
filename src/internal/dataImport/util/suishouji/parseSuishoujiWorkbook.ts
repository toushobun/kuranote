import ExcelJS from "exceljs";

import type {
  SuishoujiAccount,
  SuishoujiSheetName,
  SuishoujiTransferRow,
  SuishoujiWorkbook,
} from "internal/dataImport/entity/suishouji";
import { suishoujiFileErrorMessages } from "internal/dataImport/errors";
import { cellToText } from "internal/dataImport/util/cellText";
import { readWorksheetPhotos } from "internal/dataImport/util/readWorksheetPhotos";

export const suishoujiPhotoColumnNames = ["图片1", "图片2"] as const;

/** 各表必须有的列；「项目」「成员」「记账人」等其他列不读取。 */
const requiredColumnsBySheet: Record<SuishoujiSheetName, readonly string[]> = {
  支出: [
    "日期",
    "一级分类",
    "二级分类",
    "支出账户",
    "账户币种",
    "金额",
    "商家",
    "备注",
  ],
  收入: [
    "日期",
    "一级分类",
    "二级分类",
    "收入账户",
    "账户币种",
    "金额",
    "商家",
    "备注",
  ],
  转账: ["日期", "转出账户", "转入账户", "账户币种", "金额", "商家", "备注"],
  余额变更: ["日期", "账户1", "账户币种", "金额", "备注"],
  负债变更: ["日期", "账户1", "账户币种", "金额", "备注"],
};

const ignoredColumns = ["成员", "项目"] as const;

const suishoujiSheetNames = Object.keys(
  requiredColumnsBySheet,
) as SuishoujiSheetName[];

export type ParseSuishoujiWorkbookResult =
  | { message: string; ok: false }
  | { ok: true; workbook: SuishoujiWorkbook };

type SheetRow = {
  get: (column: string) => string;
  rowNumber: number;
};

function readSheet(worksheet: ExcelJS.Worksheet) {
  let header: string[] | null = null;
  let headerRowNumber = 0;
  const rows: SheetRow[] = [];
  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    const cells: string[] = [];
    for (let column = 1; column <= row.cellCount; column += 1) {
      cells.push(cellToText(row.getCell(column).value).trim());
    }
    if (cells.every((cell) => cell.length === 0)) return;
    if (!header) {
      header = cells;
      headerRowNumber = rowNumber;
      return;
    }
    const columns = header;
    rows.push({
      get: (column) => cells[columns.indexOf(column)] ?? "",
      rowNumber,
    });
  });
  return { header: header ?? ([] as string[]), headerRowNumber, rows };
}

/**
 * 解析随手记导出的 xlsx：按工作表名识别支出 / 收入 / 转账 / 余额变更 / 负债变更，
 * 只读取导入需要的列；照片为贴在「图片N」列格子里的浮动图片。
 */
export async function parseSuishoujiWorkbook(
  buffer: ArrayBuffer,
): Promise<ParseSuishoujiWorkbookResult> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    return { message: suishoujiFileErrorMessages.fileUnreadable, ok: false };
  }

  const result: SuishoujiWorkbook = {
    adjustments: [],
    crossCurrencyTransfers: [],
    hasIgnoredColumns: false,
    incomeExpenses: [],
    transferPhotoCount: 0,
    transfers: [],
  };
  let recognizedSheetCount = 0;

  for (const worksheet of workbook.worksheets) {
    const sheet = suishoujiSheetNames.find(
      (name) => name === worksheet.name.trim(),
    );
    if (!sheet) continue;
    const { header, headerRowNumber, rows } = readSheet(worksheet);
    if (!header.includes("交易类型")) continue;
    const missing = requiredColumnsBySheet[sheet].filter(
      (column) => !header.includes(column),
    );
    if (missing.length > 0) {
      return {
        message: suishoujiFileErrorMessages.missingColumns(sheet, missing),
        ok: false,
      };
    }
    recognizedSheetCount += 1;

    const dataRows = rows.filter((row) => row.get("交易类型"));
    const account = (row: SheetRow, column: string): SuishoujiAccount => ({
      currency: row.get("账户币种"),
      name: row.get(column),
    });
    const base = (row: SheetRow) => ({
      amount: row.get("金额"),
      dateText: row.get("日期"),
      note: row.get("备注"),
      origin: { rowNumber: row.rowNumber, sheet },
    });
    result.hasIgnoredColumns ||= dataRows.some((row) =>
      ignoredColumns.some((column) => row.get(column)),
    );

    if (sheet === "支出" || sheet === "收入") {
      const { photosByRow } = readWorksheetPhotos(
        workbook,
        worksheet,
        header,
        headerRowNumber,
        suishoujiPhotoColumnNames,
      );
      for (const row of dataRows) {
        result.incomeExpenses.push({
          ...base(row),
          account: account(row, sheet === "支出" ? "支出账户" : "收入账户"),
          childCategoryName: row.get("二级分类"),
          merchant: row.get("商家"),
          parentCategoryName: row.get("一级分类"),
          photos: photosByRow.get(row.rowNumber) ?? [],
          type: sheet === "支出" ? "expense" : "income",
        });
      }
    } else if (sheet === "转账") {
      result.transferPhotoCount += worksheet.getImages().length;
      for (const row of dataRows) {
        result.transfers.push({
          ...base(row),
          fromAccount: account(row, "转出账户"),
          merchant: row.get("商家"),
          toAccount: account(row, "转入账户"),
        });
      }
    } else {
      for (const row of dataRows) {
        result.adjustments.push({
          ...base(row),
          account: account(row, "账户1"),
        });
      }
    }
  }

  if (recognizedSheetCount === 0) {
    return { message: suishoujiFileErrorMessages.notSuishoujiFile, ok: false };
  }
  return { ok: true, workbook: normalizeTransferCurrencies(result) };
}

/**
 * 随手记转账表只有一个「账户币种」（转出金额的币种）。转入、转出账户改用该账户在
 * 收支 / 余额变更里使用的币种（没有出现过时沿用转账行的币种）；两边币种不同的转账
 * 缺少到账金额，单独列出，不导入。
 */
function normalizeTransferCurrencies(
  workbook: SuishoujiWorkbook,
): SuishoujiWorkbook {
  const currencyByName = new Map<string, string>();
  for (const { account } of [
    ...workbook.incomeExpenses,
    ...workbook.adjustments,
  ]) {
    if (!currencyByName.has(account.name))
      currencyByName.set(account.name, account.currency);
  }
  const withHomeCurrency = (account: SuishoujiAccount) => ({
    ...account,
    currency: currencyByName.get(account.name) ?? account.currency,
  });
  const transfers: SuishoujiTransferRow[] = [];
  const crossCurrencyTransfers: SuishoujiTransferRow[] = [];
  for (const row of workbook.transfers) {
    const normalized = {
      ...row,
      fromAccount: withHomeCurrency(row.fromAccount),
      toAccount: withHomeCurrency(row.toAccount),
    };
    if (normalized.fromAccount.currency === normalized.toAccount.currency)
      transfers.push(normalized);
    else crossCurrencyTransfers.push(normalized);
  }
  return { ...workbook, crossCurrencyTransfers, transfers };
}
