import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { routePaths } from "config/paths";

import { consumePendingFilterOpen } from "./pendingFilterOpen";
import { TransactionsLoadingHeader } from "./TransactionsLoadingHeader";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

afterEach(() => {
  cleanup();
  consumePendingFilterOpen();
  push.mockReset();
});

describe("TransactionsLoadingHeader", () => {
  it("加载中点搜索直接进入搜索页", () => {
    render(<TransactionsLoadingHeader />);

    fireEvent.click(screen.getByRole("button", { name: "搜索" }));

    expect(push).toHaveBeenCalledWith(routePaths.transactionsSearch);
  });

  it("加载中点筛选记下请求，按钮保持按下", () => {
    render(<TransactionsLoadingHeader />);
    const filterButton = screen.getByRole("button", { name: "筛选" });

    fireEvent.click(filterButton);

    expect(filterButton).toHaveAttribute("aria-pressed", "true");
    expect(consumePendingFilterOpen()).toBe(true);
  });
});
