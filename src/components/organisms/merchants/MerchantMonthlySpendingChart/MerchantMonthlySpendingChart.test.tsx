import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createMerchantSpendingSummary } from "test/mocks/merchantSpending";

import { MerchantMonthlySpendingChart } from "./MerchantMonthlySpendingChart";

function renderChart(
  summary = createMerchantSpendingSummary(),
  handlers = { onChangeYear: vi.fn(), onSelectMonth: vi.fn() },
) {
  render(
    <MerchantMonthlySpendingChart
      flow="expense"
      selectedMonthIndex={11}
      summary={summary}
      {...handlers}
    />,
  );
  return handlers;
}

describe("MerchantMonthlySpendingChart", () => {
  it("点有记录的月份回传下标，没有记录的月份点了不动", () => {
    const months = createMerchantSpendingSummary().months.map((month, index) =>
      index === 2 ? { ...month, expense: "0", transactionCount: 0 } : month,
    );
    const { onSelectMonth } = renderChart(
      createMerchantSpendingSummary({ months }),
    );

    expect(screen.getByRole("button", { name: "12月 ¥7,880" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "8月 ¥13,260" }));
    fireEvent.click(screen.getByRole("button", { name: "3月 ¥0" }));
    expect(onSelectMonth).toHaveBeenCalledTimes(1);
    expect(onSelectMonth).toHaveBeenCalledWith(7);
  });

  it("只能切到有记录的年份", () => {
    const { onChangeYear } = renderChart();

    expect(screen.getByRole("button", { name: "下一年" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "上一年" }));
    expect(onChangeYear).toHaveBeenCalledWith(2025);
  });
});
