import { describe, expect, it, vi } from "vitest";
import {
  makeImportPayment,
  makeIncomeExpenseUnit,
} from "test/mocks/dataImport";
import { validateImportLinkRates } from "./dataImportLinkRates";
import { fetchDailyLinkExchangeRate } from "./fetchDailyLinkExchangeRate";

vi.mock("./fetchDailyLinkExchangeRate", () => ({
  fetchDailyLinkExchangeRate: vi.fn(),
}));

describe("validateImportLinkRates", () => {
  it("跨币种按收入的东京日期查汇率，同币种不请求，重复查询合并", async () => {
    const fetchRate = vi.mocked(fetchDailyLinkExchangeRate);
    fetchRate.mockResolvedValue(null);
    const expense = makeIncomeExpenseUnit({ rowNumber: 2 });
    const income = makeIncomeExpenseUnit({
      rowNumber: 3,
      originalExpenseRow: 2,
      transactionType: "income",
      transactionAt: "2026-11-24 16:00:00",
      payments: [makeImportPayment({ accountCurrency: "CNY" })],
    });
    const duplicate = makeIncomeExpenseUnit({
      rowNumber: 4,
      originalExpenseRow: 2,
      transactionType: "income",
      transactionAt: "2026-11-24 16:30:00",
      payments: [makeImportPayment({ accountCurrency: "CNY" })],
    });
    const sameCurrency = makeIncomeExpenseUnit({
      rowNumber: 5,
      originalExpenseRow: 2,
      transactionType: "income",
    });
    const units = [expense, income, duplicate, sameCurrency];
    const issues = await validateImportLinkRates(units, 0);
    expect(fetchRate).toHaveBeenCalledExactlyOnceWith(
      "CNY",
      "JPY",
      "2026-11-25",
    );
    expect(issues).toMatchObject([
      { rowNumber: 3, column: "原支出行" },
      { rowNumber: 4, column: "原支出行" },
    ]);

    fetchRate.mockResolvedValue({ rate: 23.5, rateDate: "2026-11-25" });
    await expect(validateImportLinkRates(units, 0)).resolves.toEqual([]);
  });
});
