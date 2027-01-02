import ExcelJS from "exceljs";

import { paymentSeparator } from "config/dataImportExportFormat";
import {
  balanceAdjustmentColumns,
  importFailureReasonColumnName,
  incomeExpenseColumns,
  incomeExpensePaymentColumnNames,
  incomeExpensePaymentColumns,
  transferColumns,
  type ImportJobFailedRow,
} from "internal/dataImport";
import type { AccountType } from "internal/account";
import { getAccountTypeLabel } from "utils/accounts";
import { addImportFormatSheet } from "utils/dataExportWorkbook";
import {
  localizeImportSheet,
  localizeImportValue,
} from "internal/dataImport/entity/importLocalization";

const reasonColumn = { name: importFailureReasonColumnName };

function writeAccount(
  row: ExcelJS.Row,
  account: {
    accountCurrency: string;
    accountHolder: string | null;
    accountName: string;
    accountType: AccountType;
  },
  prefix = "",
) {
  const column = `${prefix}账户`;
  row.getCell(column).value = account.accountName;
  row.getCell(`${column}币种`).value = account.accountCurrency;
  row.getCell(`${column}持有人`).value = account.accountHolder ?? "";
  row.getCell(`${column}类型`).value = getAccountTypeLabel(account.accountType);
}

/**
 * 「下载失败的行」（#1242）：失败的行按本应用的导入格式写回 Excel，
 * 最后一列写失败原因；改好后可以直接在「数据导入」导入这份文件。
 * 照片不写进文件；退款、报销的原支出也失败时改指向新文件里的行。
 */
export async function buildFailedImportRowsWorkbook(
  rows: ImportJobFailedRow[],
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const groups = rows.flatMap(({ reason, unit }) =>
    unit.kind === "incomeExpense" ? [{ group: unit.group, reason }] : [],
  );
  const multiPayment = groups.some(({ group }) =>
    group.items.some((item) => item.payments.length > 1),
  );
  const incomeExpense = addImportFormatSheet(
    workbook,
    localizeImportSheet("incomeExpense"),
    [
      ...incomeExpenseColumns.filter(
        (column) =>
          multiPayment ||
          column.name !== incomeExpensePaymentColumnNames.paymentAmount,
      ),
      reasonColumn,
    ],
  );
  const transfer = addImportFormatSheet(
    workbook,
    localizeImportSheet("transfer"),
    [...transferColumns, reasonColumn],
  );
  const adjustment = addImportFormatSheet(
    workbook,
    localizeImportSheet("balanceAdjustment"),
    [...balanceAdjustmentColumns, reasonColumn],
  );

  // 原文件行号 → 新文件行号，退款、报销的「原支出行」跟着改。
  const newRowByOriginal = new Map<number, number>();
  let nextRow = 2;
  for (const { group } of groups) {
    for (const item of group.items)
      newRowByOriginal.set(item.rowNumber, nextRow++);
  }

  let billNumber = 0;
  for (const { group, reason } of groups) {
    const billRef = group.items.length > 1 ? ++billNumber : "";
    group.items.forEach((item, index) => {
      const row = incomeExpense.addRow({
        账单关联: billRef,
        日期: item.transactionAt,
        商家分类: item.merchantTag ?? "",
        商家: item.merchantName ?? "",
        交易类型:
          item.transactionType === "income"
            ? localizeImportValue("收入")
            : localizeImportValue("支出"),
        一级分类: item.parentCategoryName,
        二级分类: item.childCategoryName ?? "",
        金额: item.amount,
        待报销: item.pendingReimbursement ? localizeImportValue("是") : "",
        原支出行: item.originalExpenseRow
          ? (newRowByOriginal.get(item.originalExpenseRow) ?? "")
          : "",
        备注: item.note ?? "",
        [importFailureReasonColumnName]: index === 0 ? reason : "",
      });
      if (item.payments.length === 1) {
        writeAccount(row, item.payments[0]);
      } else if (index > 0) {
        for (const name of incomeExpensePaymentColumns)
          row.getCell(name).value = "-";
      } else {
        const join = (values: string[]) => values.join(paymentSeparator);
        row.getCell("账户").value = join(
          item.payments.map((payment) => payment.accountName),
        );
        row.getCell("账户币种").value = item.payments[0].accountCurrency;
        row.getCell("账户持有人").value = join(
          item.payments.map((payment) => payment.accountHolder ?? ""),
        );
        row.getCell("账户类型").value = join(
          item.payments.map((payment) =>
            getAccountTypeLabel(payment.accountType),
          ),
        );
        row.getCell("付款金额").value = join(
          item.payments.map((payment) => payment.amount ?? ""),
        );
      }
    });
  }

  for (const { reason, unit } of rows) {
    if (unit.kind === "transfer") {
      const { row: item } = unit;
      const row = transfer.addRow({
        交易类型: localizeImportValue("转账"),
        日期: item.transactionAt,
        金额: item.amount,
        到账金额: item.targetAmount ?? "",
        手续费: item.feeAmount ?? "",
        备注: item.note ?? "",
        [importFailureReasonColumnName]: reason,
      });
      writeAccount(
        row,
        {
          accountCurrency: item.fromAccountCurrency,
          accountHolder: item.fromAccountHolder,
          accountName: item.fromAccountName,
          accountType: item.fromAccountType,
        },
        "转出",
      );
      writeAccount(
        row,
        {
          accountCurrency: item.toAccountCurrency,
          accountHolder: item.toAccountHolder,
          accountName: item.toAccountName,
          accountType: item.toAccountType,
        },
        "转入",
      );
    } else if (unit.kind === "balanceAdjustment") {
      const row = adjustment.addRow({
        交易类型: localizeImportValue("余额变更"),
        日期: unit.row.transactionAt,
        金额: unit.row.amount,
        备注: unit.row.note ?? "",
        [importFailureReasonColumnName]: reason,
      });
      writeAccount(row, unit.row);
    }
  }
  return (await workbook.xlsx.writeBuffer()) as unknown as ArrayBuffer;
}
