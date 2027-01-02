import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import TransactionsLoadingPage from "./loading";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  cleanup();
});

describe("TransactionsLoadingPage", () => {
  it("显示明细页面的加载状态", () => {
    const { container } = render(<TransactionsLoadingPage />);

    expect(within(container).getByRole("status")).toBeInTheDocument();
    expect(
      within(container).getByRole("heading", { name: "小票明细" }),
    ).toBeInTheDocument();
  });

  it("加载中顶部一排也固定置顶", () => {
    const { container } = render(<TransactionsLoadingPage />);
    const heading = within(container).getByRole("heading", {
      name: "小票明细",
    });
    let element: HTMLElement | null = heading;
    while (element && getComputedStyle(element).position !== "sticky") {
      element = element.parentElement;
    }

    expect(element).not.toBeNull();
  });
});
