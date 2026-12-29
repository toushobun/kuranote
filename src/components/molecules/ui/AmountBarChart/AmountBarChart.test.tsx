import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AmountBarChart } from "./AmountBarChart";

afterEach(() => {
  cleanup();
});

const bars = [
  { amount: 1000, label: "1", name: "1月" },
  { amount: 3000, label: "2", name: "2月" },
  { amount: 0, label: "3", name: "3月" },
];

describe("AmountBarChart", () => {
  it("加深的一根标出金额；不可点时整体是一张图", () => {
    render(
      <AmountBarChart
        ariaLabel="每月支出"
        barGap={6}
        barMaxWidth={16}
        bars={bars}
        currency="JPY"
        height={150}
        highlightIndex={1}
        highlightTestId="highlight"
      />,
    );

    expect(screen.getByRole("img", { name: "每月支出" })).toBeInTheDocument();
    expect(screen.getByTestId("highlight")).toHaveTextContent("¥3,000");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("可点时每根柱子是按钮，点了回传下标", () => {
    const onSelectBar = vi.fn();
    render(
      <AmountBarChart
        ariaLabel="每月支出"
        barGap={6}
        barMaxWidth={16}
        bars={bars}
        currency="JPY"
        height={150}
        highlightIndex={1}
        onSelectBar={onSelectBar}
      />,
    );

    expect(screen.getByRole("button", { name: "2月 ¥3,000" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "1月 ¥1,000" }));
    expect(onSelectBar).toHaveBeenCalledWith(0);
  });
});
