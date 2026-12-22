import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { navigationLocationMock } from "test/mocks/navigation";

import { TransactionPageTopBar } from "./TransactionPageTopBar";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

afterEach(() => {
  cleanup();
  navigationLocationMock.searchParams = new URLSearchParams();
});

describe("TransactionPageTopBar", () => {
  it("保留关闭链接的地址及可访问名称", () => {
    render(<TransactionPageTopBar title="记一笔" />);

    expect(screen.getByRole("heading", { name: "记一笔" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "关闭" })).toHaveAttribute(
      "href",
      "/transactions",
    );
  });

  it.each([
    "/transactions/search?q=%E5%92%96%E5%95%A1",
    "/transactions?group=merchant&type=expense",
  ])("从搜索结果或筛选后的明细进入时返回原来的结果：%s", (returnTo) => {
    navigationLocationMock.searchParams = new URLSearchParams({ returnTo });
    render(<TransactionPageTopBar title="记录详情" />);

    expect(screen.getByRole("link", { name: "关闭" })).toHaveAttribute(
      "href",
      returnTo,
    );
  });

  it("returnTo 不是明细页或搜索页时回到明细页", () => {
    navigationLocationMock.searchParams = new URLSearchParams({
      returnTo: "https://example.com",
    });
    render(<TransactionPageTopBar title="记录详情" />);

    expect(screen.getByRole("link", { name: "关闭" })).toHaveAttribute(
      "href",
      "/transactions",
    );
  });
});
