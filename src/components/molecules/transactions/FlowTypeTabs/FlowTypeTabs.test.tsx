import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FlowTypeTabs } from "./FlowTypeTabs";

afterEach(() => {
  cleanup();
});

describe("FlowTypeTabs", () => {
  it("显示支出和收入并标记当前方向", () => {
    render(
      <FlowTypeTabs ariaLabel="收支类型" onChange={() => {}} value="income" />,
    );

    expect(screen.getByRole("group", { name: "收支类型" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "支出" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "收入" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("选中项使用该方向的收支颜色", () => {
    const { rerender } = render(
      <FlowTypeTabs ariaLabel="收支类型" onChange={() => {}} value="expense" />,
    );
    const expenseStyle = getComputedStyle(
      screen.getByRole("button", { name: "支出" }),
    );
    expect(expenseStyle.backgroundColor).toBe("var(--user-theme-negative-bg)");
    expect(expenseStyle.color).toBe("var(--user-theme-negative-amount)");

    rerender(
      <FlowTypeTabs ariaLabel="收支类型" onChange={() => {}} value="income" />,
    );
    const incomeStyle = getComputedStyle(
      screen.getByRole("button", { name: "收入" }),
    );
    expect(incomeStyle.backgroundColor).toBe("var(--user-theme-income-bg)");
    expect(incomeStyle.color).toBe("var(--user-theme-income-amount)");
  });

  it("点击另一方向时通知切换", () => {
    const onChange = vi.fn();
    render(
      <FlowTypeTabs ariaLabel="收支类型" onChange={onChange} value="expense" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "收入" }));

    expect(onChange).toHaveBeenCalledWith("income");
  });

  it("加载画面里不能点，但样子不变灰", () => {
    render(<FlowTypeTabs ariaLabel="收支类型" disabled value="expense" />);

    const income = screen.getByRole("button", { name: "收入" });
    expect(income).not.toBeDisabled();
    expect(getComputedStyle(income.parentElement!).pointerEvents).toBe("none");
  });
});
