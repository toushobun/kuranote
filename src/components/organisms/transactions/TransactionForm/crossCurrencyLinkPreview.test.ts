import { describe, expect, it } from "vitest";
import { getAmountDecimalPlaces } from "utils/transactionAmountInput";
import {
  formatCrossCurrencyRate,
  getRemainingAfterLinkPreview,
  previewCrossCurrencyLink,
} from "./crossCurrencyLinkPreview";

describe("Issue #1147 跨币种退款与报销预览", () => {
  it.each([
    ["JPY", 0],
    ["KRW", 0],
    ["CNY", 2],
    ["KWD", 3],
    ["ZZZ", 0],
  ])(
    "小数位与数据库 transaction_currency_decimal_places 一致：%s",
    (currency, digits) => {
      expect(getAmountDecimalPlaces(currency)).toBe(digits);
    },
  );

  it.each([
    ["84.00", "2000", 23.8124, "2000", "2000", "0", "84.00"],
    ["83.99", "2000", 23.8124, "2000", "2000", "0", "83.99"],
    ["80.00", "2000", 23.8124, "1905", "1905", "0", "80.00"],
    ["980", "23647", 24.1298, "23647", "23647", "0", "980"],
    ["40.00", "809", 23.5, "940", "809", "5.57", "34.43"],
  ])(
    "转换 %s CNY，剩余 %s JPY，汇率 %s",
    (amount, remaining, rate, converted, actual, surplus, folded) => {
      expect(
        previewCrossCurrencyLink({
          amount,
          incomeCurrency: "CNY",
          targetCurrency: "JPY",
          remainingAmount: remaining,
          rate,
        }),
      ).toMatchObject({
        convertedAmount: converted,
        actualTargetAmount: actual,
        businessNetAmount: surplus,
        foldedBackAmount: folded,
      });
    },
  );

  it.each([
    ["80", "80", "0"],
    ["100", "100", "0"],
    ["120", "100", "20"],
  ])("同币种汇率为 1 时保持原结果：%s JPY", (amount, actual, surplus) => {
    expect(
      previewCrossCurrencyLink({
        amount,
        incomeCurrency: "JPY",
        targetCurrency: "JPY",
        remainingAmount: "100",
        rate: 1,
      }),
    ).toMatchObject({
      convertedAmount: amount,
      actualTargetAmount: actual,
      foldedBackAmount: actual,
      businessNetAmount: surplus,
    });
  });

  it.each([
    ["3280", "3258", "22"],
    ["0.005", "0.002", "0.003"],
    ["1.000", "1.001", "-0.001"],
  ])("用最小货币单位计算剩余：%s - %s", (remaining, applied, expected) => {
    expect(getRemainingAfterLinkPreview(remaining, applied)).toBe(expected);
  });

  it("缺失或无效汇率时不给出虚假的换算", () => {
    expect(
      previewCrossCurrencyLink({
        amount: "84.00",
        incomeCurrency: "CNY",
        targetCurrency: "JPY",
        remainingAmount: "2000",
        rate: Number.NaN,
      }),
    ).toBeNull();
  });

  it("汇率文案沿用转账的 4 位有效数字，显示实际汇率日期", () => {
    expect(
      formatCrossCurrencyRate(23.8124, "CNY", "JPY", "2026-11-20"),
    ).toEqual({
      base: "CNY",
      quote: "JPY",
      value: "23.81",
      date: "11/20",
    });
  });
});
