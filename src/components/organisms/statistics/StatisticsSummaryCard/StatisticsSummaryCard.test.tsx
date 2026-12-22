import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { UserThemeProvider } from "theme/UserThemeProvider";

import { StatisticsSummaryCard } from "./StatisticsSummaryCard";

afterEach(() => {
  cleanup();
});

const summary = {
  balance: "-5000",
  currency: "JPY",
  expense: "15000",
  income: "10000",
};

function renderCard(
  props: Partial<Parameters<typeof StatisticsSummaryCard>[0]> = {},
) {
  return render(
    <UserThemeProvider>
      <StatisticsSummaryCard
        elapsedDayCount={10}
        flowType="expense"
        previousTotal="10000"
        summary={summary}
        {...props}
      />
    </UserThemeProvider>,
  );
}

describe("StatisticsSummaryCard", () => {
  it("支出比上个月多时显示上升百分比与日均", () => {
    renderCard();

    expect(screen.getByText("比上月 ↑50%")).toBeInTheDocument();
    expect(screen.getByText("¥1,500")).toBeInTheDocument();
    expect(screen.getByAltText("数硬币的小猫")).toHaveAttribute(
      "src",
      expect.stringContaining("statistics_coins_amber_warmth.png"),
    );
  });

  it("上个月没有金额时不显示比较；未来的月份日均显示破折号", () => {
    renderCard({ elapsedDayCount: 0, previousTotal: "0" });

    expect(screen.queryByText(/比上月/)).not.toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("收入方向把支出放进下方指标", () => {
    renderCard({ flowType: "income" });

    expect(
      screen.getByRole("heading", { name: "本月收入" }),
    ).toBeInTheDocument();
    expect(screen.getByText("支出")).toBeInTheDocument();
    expect(screen.getByText("日均收入")).toBeInTheDocument();
    expect(screen.getByText("比上月 持平")).toBeInTheDocument();
  });
});
