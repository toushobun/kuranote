import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { StatisticsShareChart } from "./StatisticsShareChart";

afterEach(() => {
  cleanup();
});

const slices = [
  { amount: 900, id: "a", isOther: false, name: "买菜", percent: 90 },
  { amount: 50, id: "b", isOther: false, name: "外食", percent: 5 },
  { amount: 50, id: "other", isOther: true, name: "其他", percent: 5 },
];

function renderChart() {
  return render(
    <StatisticsShareChart
      centerLabel="总支出"
      currency="JPY"
      sliceHref={(slice) => `/transactions?category=${slice.id}`}
      slices={slices}
      total="1000"
    />,
  );
}

describe("StatisticsShareChart", () => {
  it("图例点进分类明细，「其他」不能点（#1337）", () => {
    renderChart();

    expect(screen.getByRole("link", { name: /买菜/ })).toHaveAttribute(
      "href",
      "/transactions?category=a",
    );
    expect(screen.queryByRole("link", { name: /其他/ })).toBeNull();
  });

  it("中间显示合计，图例列出每个扇区的百分比", () => {
    renderChart();

    expect(screen.getByText("总支出")).toBeInTheDocument();
    expect(screen.getByText("¥1,000")).toBeInTheDocument();
    const legend = screen.getByRole("list");
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["买菜90%", "外食5%", "其他5%"]);
  });

  it("只在足够宽的扇区上写百分比", () => {
    const { container } = renderChart();

    expect(
      [...container.querySelectorAll("text")].map((text) => text.textContent),
    ).toEqual(["90%"]);
  });
});
