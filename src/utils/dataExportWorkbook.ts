import {
  paymentSeparator,
  paymentSeparatorPattern,
} from "config/dataImportExportFormat";
import ExcelJS from "exceljs";

import type { AccountExportSummary } from "internal/account";
import {
  IncompleteDataExportError,
  dataExportErrorMessages,
  AccountSeparatorDataExportError,
  type DataExport,
} from "internal/dataExport";
import {
  incomeExpenseColumns,
  incomeExpensePhotoColumnNames,
  incomeExpensePhotoColumns,
  incomeExpensePaymentColumnNames,
  incomeExpensePaymentColumns,
  transferColumns,
  balanceAdjustmentColumns,
  type ImportColumnDef,
} from "internal/dataImport";
import { themeColorTokens } from "theme/themeColorTokens";
import { getAccountTypeLabel } from "utils/accounts";
import { formatDateTimeLocalInputValue } from "utils/transactions";
import {
  localizeImportColumn,
  localizeImportSheet,
  localizeImportValue,
} from "internal/dataImport/entity/importLocalization";

const photoRowHeight = 90;
const photoColumnWidth = 12;
const photoDownloadConcurrency = 4;

type PhotoWorkbookOptions = {
  downloadPhoto?: (url: string) => Promise<Uint8Array>;
  onPhotoProgress?: (done: number, total: number) => void;
};

async function fetchPhoto(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(dataExportErrorMessages.downloadFailed);
  return new Uint8Array(await response.arrayBuffer());
}

/** 导入格式的工作表：加粗绿底表头、冻结首行；导出与「下载失败的行」共用。 */
export function addImportFormatSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  columns: { name: string }[],
) {
  const sheet = workbook.addWorksheet(name);
  // 表头写当前语言，单元格仍按简体中文列名（key）写入（#1148）。
  sheet.columns = columns.map(({ name }) => ({
    header: localizeImportColumn(name),
    key: name,
    width: name === "备注" ? 36 : 22,
  }));
  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF92D050" },
    };
  });
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  return sheet;
}

export async function buildDataExportWorkbook(
  data: DataExport,
  options?: PhotoWorkbookOptions,
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const createSheet = (name: string, columns: ImportColumnDef[]) =>
    addImportFormatSheet(workbook, name, columns);
  const withPhotos = Boolean(data.photos?.length);
  const incomeExpense = createSheet(localizeImportSheet("incomeExpense"), [
    ...incomeExpenseColumns.filter(
      (column) =>
        column.name !== incomeExpensePaymentColumnNames.paymentAmount ||
        data.records.some(
          (record) => record.type === "normal" && record.payments.length > 1,
        ),
    ),
    ...(withPhotos ? incomeExpensePhotoColumns : []),
  ]);
  if (withPhotos) {
    for (const name of incomeExpensePhotoColumnNames) {
      incomeExpense.getColumn(name).width = photoColumnWidth;
    }
  }
  const photosByRecord = new Map<string, NonNullable<DataExport["photos"]>>();
  for (const photo of data.photos ?? []) {
    const recordPhotos = photosByRecord.get(photo.recordId) ?? [];
    recordPhotos.push(photo);
    photosByRecord.set(photo.recordId, recordPhotos);
  }
  for (const photos of photosByRecord.values()) {
    photos.sort((a, b) => a.sortOrder - b.sortOrder);
  }
  const photoTasks: { column: number; row: number; url: string }[] = [];
  const transfer = createSheet(
    localizeImportSheet("transfer"),
    transferColumns,
  );
  const adjustment = createSheet(
    localizeImportSheet("balanceAdjustment"),
    balanceAdjustmentColumns,
  );
  const accounts = new Map(
    data.accounts.map((account) => [account.id, account]),
  );
  const categories = new Map(
    data.categories.map((category) => [category.id, category]),
  );
  const merchants = new Map(
    data.merchants.map((merchant) => [merchant.id, merchant]),
  );

  function requireExportAccount(account: AccountExportSummary | undefined) {
    if (!account) throw new IncompleteDataExportError();
    return account;
  }

  function requireIncomeExpenseExportAccount(
    account: AccountExportSummary | undefined,
  ) {
    account = requireExportAccount(account);
    if (
      paymentSeparatorPattern.test(account.name) ||
      paymentSeparatorPattern.test(account.holder?.name ?? "")
    )
      throw new AccountSeparatorDataExportError();
    return account;
  }

  function writeAccount(
    row: ExcelJS.Row,
    account: AccountExportSummary | undefined,
    prefix = "",
  ) {
    account = requireExportAccount(account);
    const accountColumn = `${prefix}账户`;
    row.getCell(accountColumn).value = account.name;
    row.getCell(`${accountColumn}币种`).value = account.currency;
    row.getCell(`${accountColumn}持有人`).value = account.holder?.name ?? "";
    row.getCell(`${accountColumn}类型`).value = getAccountTypeLabel(
      account.type,
    );
    if (account.holder?.displayColor) {
      const argb = `FF${themeColorTokens[account.holder.displayColor].accent.slice(1).toUpperCase()}`;
      for (const name of [accountColumn, `${accountColumn}持有人`]) {
        row.getCell(name).font = { color: { argb } };
      }
    }
  }

  // 先确定全部收支明细的 Excel 行号，允许关联指向后面的记录。
  const expenseRowById = new Map<string, number>();
  let nextRow = 2;
  for (const record of data.records) {
    if (record.type !== "normal") continue;
    for (const item of record.items) {
      if (item.id) expenseRowById.set(item.id, nextRow);
      nextRow += 1;
    }
  }
  let billNumber = 0;
  for (const record of data.records) {
    if (record.items.length === 0) throw new IncompleteDataExportError();
    const common = {
      日期: formatDateTimeLocalInputValue(record.transactionAt).replace(
        "T",
        " ",
      ),
      记账人: record.recorderName,
      备注: record.note,
    };
    if (record.type === "transfer") {
      const fee = record.items.find((item) => item.categoryId !== null);
      const from = record.items.find(
        (item) => item.categoryId === null && Number(item.balanceDelta) < 0,
      );
      const to = record.items.find(
        (item) => item.categoryId === null && Number(item.balanceDelta) > 0,
      );
      if (
        record.items.length !== (fee ? 3 : 2) ||
        !from ||
        !to ||
        from.accountId === to.accountId
      ) {
        throw new IncompleteDataExportError();
      }
      const fromCurrency = accounts.get(from.accountId)?.currency;
      const toCurrency = accounts.get(to.accountId)?.currency;
      const row = transfer.addRow({
        ...common,
        交易类型: localizeImportValue("转账"),
        金额: Number(from.amount),
        到账金额: fromCurrency !== toCurrency ? Number(to.amount) : "",
        手续费: fee ? Number(fee.amount) : "",
      });
      writeAccount(row, accounts.get(from.accountId), "转出");
      writeAccount(row, accounts.get(to.accountId), "转入");
    } else if (record.type === "balance_adjustment") {
      for (const item of record.items) {
        const row = adjustment.addRow({
          ...common,
          交易类型: localizeImportValue("余额变更"),
          金额: Number(item.balanceDelta),
        });
        writeAccount(row, accounts.get(item.accountId));
      }
    } else {
      billNumber += 1;
      if (record.payments.length === 0) throw new IncompleteDataExportError();
      const merchant = record.merchantId
        ? merchants.get(record.merchantId)
        : undefined;
      for (const [index, item] of record.items.entries()) {
        const category = item.categoryId
          ? categories.get(item.categoryId)
          : undefined;
        if (!category) throw new IncompleteDataExportError();
        const parent = category.parent_id
          ? categories.get(category.parent_id)
          : undefined;
        if (category.parent_id && !parent)
          throw new IncompleteDataExportError();
        const row = incomeExpense.addRow({
          ...common,
          账单关联: billNumber,
          商家分类: merchant?.tagNames.join("、") ?? "",
          商家: merchant?.name ?? "",
          交易类型:
            category.type === "income"
              ? localizeImportValue("收入")
              : localizeImportValue("支出"),
          一级分类: parent?.name ?? category.name,
          二级分类: category.parent_id ? category.name : "",
          金额: Number(item.amount),
          待报销: item.pendingReimbursement ? localizeImportValue("是") : "",
          原支出行: item.originalExpenseItemId
            ? expenseRowById.get(item.originalExpenseItemId)
            : "",
        });
        if (
          item.originalExpenseItemId &&
          !expenseRowById.has(item.originalExpenseItemId)
        )
          throw new IncompleteDataExportError();
        if (index === 0) {
          const photos = photosByRecord.get(record.id) ?? [];
          if (photos.length > incomeExpensePhotoColumnNames.length)
            throw new IncompleteDataExportError();
          if (photos.length > 0) {
            row.height = photoRowHeight;
            photos.forEach((photo, photoIndex) => {
              photoTasks.push({
                column: incomeExpense.getColumn(
                  incomeExpensePhotoColumnNames[photoIndex],
                ).number,
                row: row.number,
                url: photo.fullUrl,
              });
            });
          }
        }
        if (record.payments.length === 1) {
          writeAccount(
            row,
            requireIncomeExpenseExportAccount(
              accounts.get(record.payments[0].accountId),
            ),
          );
        } else if (index > 0) {
          for (const name of incomeExpensePaymentColumns)
            row.getCell(name).value = "-";
        } else {
          const paymentAccounts = record.payments.map((payment) =>
            requireIncomeExpenseExportAccount(accounts.get(payment.accountId)),
          );
          row.getCell("账户").value = paymentAccounts
            .map((account) => account.name)
            .join(paymentSeparator);
          row.getCell("账户币种").value = paymentAccounts[0].currency;
          row.getCell("账户持有人").value = paymentAccounts
            .map((account) => account.holder?.name ?? "")
            .join(paymentSeparator);
          row.getCell("账户类型").value = paymentAccounts
            .map((account) => getAccountTypeLabel(account.type))
            .join(paymentSeparator);
          row.getCell("付款金额").value = record.payments
            .map((payment) => payment.amount)
            .join(paymentSeparator);
        }
      }
    }
  }
  let nextTask = 0;
  let completed = 0;
  let stopped = false;
  const downloadPhoto = options?.downloadPhoto ?? fetchPhoto;
  options?.onPhotoProgress?.(0, photoTasks.length);
  await Promise.all(
    Array.from(
      { length: Math.min(photoDownloadConcurrency, photoTasks.length) },
      async () => {
        while (!stopped && nextTask < photoTasks.length) {
          const task = photoTasks[nextTask++];
          try {
            const bytes = await downloadPhoto(task.url);
            // 一个下载失败后，其它在途请求的完成回调不得恢复进度或继续派发。
            if (stopped) return;
            // 原始 Storage 文件是 JPEG；拒绝空文件或非 JPEG 响应，不能静默漏图。
            if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8)
              throw new Error(dataExportErrorMessages.downloadFailed);
            const imageId = workbook.addImage({
              buffer: bytes as never,
              extension: "jpeg",
            });
            incomeExpense.addImage(imageId, {
              tl: { col: task.column - 1, row: task.row - 1 },
              br: { col: task.column, row: task.row },
              editAs: "twoCell",
            } as unknown as Parameters<typeof incomeExpense.addImage>[1]);
            options?.onPhotoProgress?.(++completed, photoTasks.length);
          } catch (error) {
            stopped = true;
            throw error;
          }
        }
      },
    ),
  );
  return (await workbook.xlsx.writeBuffer()) as unknown as ArrayBuffer;
}
