import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { StatisticsDailyChart } from "./StatisticsDailyChart";

afterEach(() => {
  cleanup();
});

function renderChart(dailyAmounts: string[], elapsedDayCount: number) {
  return render(
    <StatisticsDailyChart
      currency="JPY"
      dailyAmounts={dailyAmounts}
      elapsedDayCount={elapsedDayCount}
      title="每日支出趋势"
    />,
  );
}

describe("StatisticsDailyChart", () => {
  it("标出金额最多的一天，并画出整齐的纵轴刻度", () => {
    const { container } = renderChart(["1000", "26800", "500", "0"], 3);

    expect(screen.getByTestId("statistics-daily-peak")).toHaveTextContent(
      "¥26,800",
    );
    expect(
      screen.getByRole("img", { name: "每日支出趋势，最多的是 2 日 ¥26,800" }),
    ).toBeInTheDocument();
    expect(screen.getByText("3万")).toBeInTheDocument();
    expect(container.querySelector('[data-bar-index="1"]')).toHaveStyle({
      height: "89.33333333333333%",
    });
  });

  it("还没到的日子显示固定高度的占位", () => {
    const { container } = renderChart(["1000", "0", "0"], 1);

    expect(container.querySelector('[data-bar-index="2"]')).toHaveStyle({
      height: "10px",
    });
  });

  it("没有金额时不显示气泡和刻度", () => {
    renderChart(["0", "0"], 2);

    expect(
      screen.queryByTestId("statistics-daily-peak"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "每日支出趋势" }),
    ).toBeInTheDocument();
  });
});
