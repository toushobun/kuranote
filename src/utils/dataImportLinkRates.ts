import { serverFallbackTimeZone } from "config/dateTime";
import {
  importIncomeLinkErrorMessages,
  type ImportExecutionUnit,
  type ImportRowIssue,
} from "internal/dataImport";
import { toTransactionTimestamp } from "internal/transaction";
import { getDateKeyInTimeZone } from "utils/transactions";
import { fetchDailyLinkExchangeRate } from "./fetchDailyLinkExchangeRate";

/** 格式检查通过后、开始写入前核对所有跨币种关联；同日同币种对只查一次。 */
export async function validateImportLinkRates(
  units: ImportExecutionUnit[],
  offsetMinutes: number,
): Promise<ImportRowIssue[]> {
  const rows = units.flatMap((unit) =>
    unit.kind === "incomeExpense" ? unit.group.items : [],
  );
  const byRow = new Map(rows.map((row) => [row.rowNumber, row]));
  const queries = new Map<
    string,
    { from: string; to: string; date: string; rowNumbers: number[] }
  >();
  for (const row of rows) {
    if (row.originalExpenseRow === undefined) continue;
    const target = byRow.get(row.originalExpenseRow);
    if (!target) continue;
    const from = row.payments[0].accountCurrency.toUpperCase();
    const to = target.payments[0].accountCurrency.toUpperCase();
    if (from === to) continue;
    const timestamp = toTransactionTimestamp(
      row.transactionAt,
      offsetMinutes,
      "import",
    );
    if (!timestamp) continue;
    const date = getDateKeyInTimeZone(timestamp, serverFallbackTimeZone);
    const key = [from, to, date].join("|");
    const query = queries.get(key);
    if (query) query.rowNumbers.push(row.rowNumber);
    else queries.set(key, { from, to, date, rowNumbers: [row.rowNumber] });
  }
  const issues: ImportRowIssue[] = [];
  // 避免大量历史记录同时请求接口。
  for (const { from, to, date, rowNumbers } of queries.values()) {
    const rate = await fetchDailyLinkExchangeRate(from, to, date);
    if (!rate) {
      for (const rowNumber of rowNumbers) {
        issues.push({
          kind: "row",
          column: "原支出行",
          message: importIncomeLinkErrorMessages.rateMissing,
          rowNumber,
          sheet: "incomeExpense",
        });
      }
    }
  }
  return issues;
}
