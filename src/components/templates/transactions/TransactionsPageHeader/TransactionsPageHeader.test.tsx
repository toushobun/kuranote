import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TransactionsPageHeader } from "./TransactionsPageHeader";

describe("TransactionsPageHeader", () => {
  it("显示标题、搜索和筛选按钮，点击分别调用对应处理", () => {
    const onSearch = vi.fn();
    const onFilter = vi.fn();
    render(<TransactionsPageHeader onFilter={onFilter} onSearch={onSearch} />);

    expect(
      screen.getByRole("heading", { name: "小票明细" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));
    fireEvent.click(screen.getByRole("button", { name: "筛选" }));

    expect(onSearch).toHaveBeenCalledOnce();
    expect(onFilter).toHaveBeenCalledOnce();
  });

  it("加载中不传处理函数时按钮照常显示", () => {
    render(<TransactionsPageHeader />);

    expect(screen.getByRole("button", { name: "搜索" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "筛选" })).toBeEnabled();
  });
});
