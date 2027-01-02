import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import DashboardLoadingPage from "./loading";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  cleanup();
});

describe("DashboardLoadingPage", () => {
  it("显示首页的加载状态", () => {
    const { container } = render(<DashboardLoadingPage />);

    expect(within(container).getByRole("status")).toBeInTheDocument();
    expect(within(container).getByText("近期记录")).toBeInTheDocument();
  });

  it("快捷入口与「查看全部」直接显示", () => {
    const { container } = render(<DashboardLoadingPage />);

    expect(
      within(container).getByRole("link", { name: "查看全部" }),
    ).toHaveAttribute("href", "/transactions");
    expect(within(container).getByText("定期记账")).toBeInTheDocument();
  });
});
