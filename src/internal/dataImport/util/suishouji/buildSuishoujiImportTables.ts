import { accountTypeOptions, type AccountType } from "internal/account";
import {
  importSheetKindLabels,
  type ImportSheetKind,
} from "internal/dataImport/entity/importSheetKind";
import type {
  EmbeddedWorksheetPhoto,
  ParsedTable,
} from "internal/dataImport/entity/parsedTable";
import type {
  SuishoujiAccount,
  SuishoujiImportDecisions,
  SuishoujiMerchantSource,
  SuishoujiRowOrigin,
  SuishoujiWorkbook,
} from "internal/dataImport/entity/suishouji";
import {
  balanceAdjustmentTypeValue,
  incomeExpensePhotoColumnNames,
  transferTypeValue,
} from "internal/dataImport/schema";
import { suishoujiFileErrorMessages } from "internal/dataImport/errors";
import { importReservedCategoryNames } from "internal/dataImport/util/importIncomeLinks";
import {
  isSuishoujiCrossCurrencyTransfer,
  suishoujiPhotoColumnNames,
} from "internal/dataImport/util/suishouji/parseSuishoujiWorkbook";
import { analyzeImportWorkbook } from "internal/dataImport/util/validateImportWorkbook";
import { guessSuishoujiAccountType } from "internal/dataImport/util/suishouji/guessSuishoujiAccountType";

export function suishoujiAccountKey(account: SuishoujiAccount) {
  return `${account.name}\u0000${account.currency}`;
}

/** 文件里出现的全部账户（名称 + 币种），按首次出现顺序，附带按名称猜的类型。 */
export function listSuishoujiAccounts(workbook: SuishoujiWorkbook) {
  const accounts = new Map<
    string,
    SuishoujiAccount & { guessedType: AccountType; key: string }
  >();
  const add = (account: SuishoujiAccount) => {
    const key = suishoujiAccountKey(account);
    if (!account.name || accounts.has(key)) return;
    accounts.set(key, {
      ...account,
      guessedType: guessSuishoujiAccountType(account.name),
      key,
    });
  };
  for (const row of workbook.incomeExpenses) add(row.account);
  for (const row of workbook.transfers) {
    add(row.fromAccount);
    add(row.toAccount);
  }
  for (const row of workbook.adjustments) add(row.account);
  return [...accounts.values()];
}

export function suishoujiOriginKey(sheet: ImportSheetKind, rowNumber: number) {
  return `${sheet}:${rowNumber}`;
}

const accountTypeLabelByValue = new Map(
  accountTypeOptions.map((option) => [option.value, option.label]),
);

const incomeExpenseHeader = [
  "日期",
  "商家",
  "交易类型",
  "一级分类",
  "二级分类",
  "账户",
  "账户币种",
  "账户类型",
  "金额",
  "备注",
];

const transferHeader = [
  "交易类型",
  "日期",
  "转出账户",
  "转出账户币种",
  "转出账户类型",
  "转入账户",
  "转入账户币种",
  "转入账户类型",
  "金额",
  "到账金额",
  "备注",
];

const balanceAdjustmentHeader = [
  "交易类型",
  "日期",
  "账户",
  "账户币种",
  "账户类型",
  "金额",
  "备注",
];

/** 与系统分类同名的随手记分类改名导入，例：「退款」→「退款（随手记）」。 */
export function suishoujiCategoryName(name: string) {
  return importReservedCategoryNames.includes(name)
    ? suishoujiFileErrorMessages.renamedCategory(name)
    : name;
}

function joinNote(...parts: string[]) {
  return parts.filter(Boolean).join(" ");
}

/** 随手记信用账户的余额以欠款为正，本应用以欠款为负：负债变更反号导入。 */
function negateAmount(amount: string) {
  if (amount.startsWith("-")) return amount.slice(1);
  return Number(amount) === 0 ? amount : `-${amount}`;
}

/**
 * 把随手记文件转换成本应用导入格式的表格（#876），之后复用现有的校验与导入流程。
 * 表格行号从 2 起连续编号；`origins` 记录每行对应的随手记原表与行号，用于显示问题位置。
 * - 支出、收入合并为「收支」表；商家按 `sources` 与用户的选择决定，
 *   勾选合并的写法相近商家改用合并后的名称；
 * - 转账表的商家没有对应字段，写在备注前面；跨币种转账带上用户确认的到账金额；
 * - 「余额变更」导入为余额变更；「负债变更」反号导入（随手记以欠款为正，本应用以欠款为负）；
 * - 「项目」按用户选择写进备注或不导入。
 */
export function buildSuishoujiImportTables(
  workbook: SuishoujiWorkbook,
  sources: readonly SuishoujiMerchantSource[],
  decisions: SuishoujiImportDecisions,
): { origins: Map<string, SuishoujiRowOrigin>; tables: ParsedTable[] } {
  const origins = new Map<string, SuishoujiRowOrigin>();
  const typeLabel = (account: SuishoujiAccount) =>
    accountTypeLabelByValue.get(
      decisions.accountTypes.get(suishoujiAccountKey(account)) ??
        guessSuishoujiAccountType(account.name),
    ) ?? "";
  const tables: ParsedTable[] = [];
  const projectNote = (project: string) =>
    decisions.projectToNote && project
      ? suishoujiFileErrorMessages.projectNote(project)
      : "";

  const photos: EmbeddedWorksheetPhoto[] = [];
  const hasPhotos =
    decisions.includePhotos &&
    workbook.incomeExpenses.some((row) => row.photos.length > 0);
  const incomeExpenseRows = workbook.incomeExpenses.map((row, index) => {
    const rowNumber = index + 2;
    origins.set(suishoujiOriginKey("incomeExpense", rowNumber), row.origin);
    const source = sources[index];
    let merchant = "";
    let note = row.note;
    if (source?.kind === "column") merchant = source.merchantName;
    if (source?.kind === "note") {
      const accepted = decisions.acceptedNoteMerchants.get(source.groupKey);
      if (accepted) {
        merchant = accepted;
        note = source.restNote;
      }
    }
    merchant =
      decisions.mergedMerchantNames.get(merchant.toLowerCase()) ?? merchant;
    if (hasPhotos) {
      for (const photo of row.photos) {
        const position = (
          suishoujiPhotoColumnNames as readonly string[]
        ).indexOf(photo.columnName);
        photos.push({
          ...photo,
          columnName: incomeExpensePhotoColumnNames[position],
          rowNumber,
        });
      }
    }
    return {
      cells: [
        row.dateText,
        merchant,
        row.type === "expense" ? "支出" : "收入",
        suishoujiCategoryName(row.parentCategoryName),
        suishoujiCategoryName(row.childCategoryName),
        row.account.name,
        row.account.currency,
        typeLabel(row.account),
        row.amount,
        joinNote(note, projectNote(row.project)),
      ],
      rowNumber,
    };
  });
  if (incomeExpenseRows.length > 0) {
    tables.push({
      headerRow: hasPhotos
        ? [
            ...incomeExpenseHeader,
            ...incomeExpensePhotoColumnNames.slice(
              0,
              suishoujiPhotoColumnNames.length,
            ),
          ]
        : incomeExpenseHeader,
      rows: incomeExpenseRows,
      sourceName: importSheetKindLabels.incomeExpense,
      ...(photos.length > 0 ? { photos } : {}),
    });
  }

  if (workbook.transfers.length > 0) {
    tables.push({
      headerRow: transferHeader,
      rows: workbook.transfers.map((row, index) => {
        const rowNumber = index + 2;
        origins.set(suishoujiOriginKey("transfer", rowNumber), row.origin);
        return {
          cells: [
            transferTypeValue,
            row.dateText,
            row.fromAccount.name,
            row.fromAccount.currency,
            typeLabel(row.fromAccount),
            row.toAccount.name,
            row.toAccount.currency,
            typeLabel(row.toAccount),
            row.amount,
            isSuishoujiCrossCurrencyTransfer(row)
              ? (decisions.transferTargetAmounts.get(row.origin.rowNumber) ??
                "")
              : "",
            joinNote(row.merchant, row.note, projectNote(row.project)),
          ],
          rowNumber,
        };
      }),
      sourceName: importSheetKindLabels.transfer,
    });
  }

  if (workbook.adjustments.length > 0) {
    tables.push({
      headerRow: balanceAdjustmentHeader,
      rows: workbook.adjustments.map((row, index) => {
        const rowNumber = index + 2;
        origins.set(
          suishoujiOriginKey("balanceAdjustment", rowNumber),
          row.origin,
        );
        return {
          cells: [
            balanceAdjustmentTypeValue,
            row.dateText,
            row.account.name,
            row.account.currency,
            typeLabel(row.account),
            row.origin.sheet === "负债变更"
              ? negateAmount(row.amount)
              : row.amount,
            joinNote(row.note, projectNote(row.project)),
          ],
          rowNumber,
        };
      }),
      sourceName: importSheetKindLabels.balanceAdjustment,
    });
  }

  return { origins, tables };
}

/** 转换后用现有规则校验，并产出执行单元与照片（浏览器端执行，不读写数据库）。 */
export function analyzeSuishoujiImport(
  workbook: SuishoujiWorkbook,
  sources: readonly SuishoujiMerchantSource[],
  decisions: SuishoujiImportDecisions,
) {
  const { origins, tables } = buildSuishoujiImportTables(
    workbook,
    sources,
    decisions,
  );
  return { ...analyzeImportWorkbook(tables), origins };
}
