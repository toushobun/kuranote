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

describe("StatisticsShareChart", () => {
  it("中间显示合计，图例列出每个扇区的百分比", () => {
    render(
      <StatisticsShareChart
        centerLabel="总支出"
        currency="JPY"
        slices={slices}
        total="1000"
      />,
    );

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
    const { container } = render(
      <StatisticsShareChart
        centerLabel="总支出"
        currency="JPY"
        slices={slices}
        total="1000"
      />,
    );

    expect(
      [...container.querySelectorAll("text")].map((text) => text.textContent),
    ).toEqual(["90%"]);
  });
});
