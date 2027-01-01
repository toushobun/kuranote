import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { createSpendingSummary } from "test/mocks/spending";

import { MonthlySpendingChart } from "./MonthlySpendingChart";

function renderChart(summary = createSpendingSummary()) {
  const handlers = {
    onChangeYear: vi.fn(),
    onOpenMonth: vi.fn(),
    onSelectMonth: vi.fn(),
  };
  function Chart() {
    const [selectedMonthIndex, setSelectedMonthIndex] = useState(11);
    return (
      <MonthlySpendingChart
        flow="expense"
        selectedMonthIndex={selectedMonthIndex}
        summary={summary}
        {...handlers}
        onSelectMonth={(index) => {
          handlers.onSelectMonth(index);
          setSelectedMonthIndex(index);
        }}
      />
    );
  }
  render(<Chart />);
  return handlers;
}

describe("MonthlySpendingChart", () => {
  it("点有记录的月份回传下标，没有记录的月份点了不动", () => {
    const months = createSpendingSummary().months.map((month, index) =>
      index === 2 ? { ...month, expense: "0", transactionCount: 0 } : month,
    );
    const { onSelectMonth } = renderChart(createSpendingSummary({ months }));

    expect(screen.getByRole("button", { name: "12月 ¥7,880" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "8月 ¥13,260" }));
    fireEvent.click(screen.getByRole("button", { name: "3月 ¥0" }));
    expect(onSelectMonth).toHaveBeenCalledTimes(1);
    expect(onSelectMonth).toHaveBeenCalledWith(7);
  });

  it("点一下选中并提示再点一次，再点同一个月才打开明细；点别的月重新计", () => {
    const { onOpenMonth } = renderChart();

    expect(screen.queryByText("再点一次查看明细")).toBeNull();
    // 默认选中的 12 月也要先点一下。
    fireEvent.click(screen.getByRole("button", { name: "12月 ¥7,880" }));
    expect(screen.getByText("再点一次查看明细")).toBeInTheDocument();
    expect(onOpenMonth).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "8月 ¥13,260" }));
    expect(onOpenMonth).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "8月 ¥13,260" }));
    expect(onOpenMonth).toHaveBeenCalledExactlyOnceWith(7);
    expect(screen.queryByText("再点一次查看明细")).toBeNull();
  });

  it("只能切到有记录的年份", () => {
    const { onChangeYear } = renderChart();

    expect(screen.getByRole("button", { name: "下一年" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "上一年" }));
    expect(onChangeYear).toHaveBeenCalledWith(2025);
  });
});
