import { cleanup, fireEvent, render, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { embeddedPageAttribute } from "utils/embeddedPage";

import { BottomNavigationBar } from "./BottomNavigationBar";

let mockedPathname = "/dashboard";

vi.mock("next/navigation", () => ({
  usePathname: () => mockedPathname,
}));

vi.mock("next/link", () => ({
  // 与 next/link 一样：点击没有被拦下时才算开始站内跳转。
  default: ({
    children,
    href,
    onNavigate,
    ...props
  }: {
    children: ReactNode;
    href: string;
    onNavigate?: () => void;
  }) => (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        if (event.defaultPrevented) return;
        event.preventDefault();
        onNavigate?.();
      }}
    >
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute(embeddedPageAttribute);
});

function renderBottomNavigationBar() {
  return render(<BottomNavigationBar />);
}

function getBottomNavigationIcons(container: HTMLElement) {
  const nav = within(container).getByRole("navigation");
  return Array.from(nav.querySelectorAll("img"));
}

describe("BottomNavigationBar", () => {
  beforeEach(() => {
    mockedPathname = "/dashboard";
  });

  it("按配置的左右分组在新增按钮两侧渲染导航", () => {
    const { container } = renderBottomNavigationBar();
    const nav = within(container).getByRole("navigation");
    const links = within(nav).getAllByRole("link");

    expect(
      links.map((link) => link.getAttribute("aria-label") ?? link.textContent),
    ).toEqual(["首页", "明细", "新增记录", "统计", "我的"]);
  });

  it("叠在记账页上的管理页里隐藏底部导航", () => {
    const { container } = renderBottomNavigationBar();
    const bar = within(container)
      .getByRole("navigation")
      .closest(".MuiPaper-root")!;
    expect(getComputedStyle(bar).display).not.toBe("none");

    document.documentElement.setAttribute(embeddedPageAttribute, "");
    expect(getComputedStyle(bar).display).toBe("none");
  });

  it("底部导航渲染对应的自定义图标", () => {
    const { container } = renderBottomNavigationBar();

    expect(
      getBottomNavigationIcons(container).map((icon) =>
        icon.getAttribute("src"),
      ),
    ).toEqual([
      "/assets/kura-icons/home.png",
      "/assets/kura-icons/transactions.png",
      "/assets/kura-icons/quick-record.png",
      "/assets/kura-icons/statistics.png",
      "/assets/kura-icons/profile.png",
    ]);
  });

  it("底部导航图标作为装饰图标隐藏无障碍信息", () => {
    const { container } = renderBottomNavigationBar();

    for (const icon of getBottomNavigationIcons(container)) {
      expect(icon).toHaveAttribute("alt", "");
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("当前路径匹配时选中对应导航", () => {
    mockedPathname = "/transactions/monthly";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("账户管理页选中我的导航", () => {
    mockedPathname = "/accounts";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container)
        .getByRole("link", { name: "我的" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("新增记录页不选中明细导航", () => {
    mockedPathname = "/transactions/new";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("编辑记录页不选中明细导航", () => {
    mockedPathname = "/transactions/00000000-0000-4000-8000-000000009999/edit";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("新增记录按钮链接到新增记账页面，并带上当前页面作为关闭后的去向", () => {
    mockedPathname = "/dashboard";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container).getByLabelText("新增记录").getAttribute("href"),
    ).toBe("/transactions/new?returnTo=%2Fdashboard");
  });

  it("在记账页上时新增记录按钮不带去向", () => {
    mockedPathname = "/transactions/new";
    const { container } = renderBottomNavigationBar();

    expect(
      within(container).getByLabelText("新增记录").getAttribute("href"),
    ).toBe("/transactions/new");
  });

  it("点导航后不等跳转完成，立刻切到目标导航的选中状态", () => {
    mockedPathname = "/transactions";
    const { container } = renderBottomNavigationBar();
    const statistics = within(container).getByRole("link", { name: "统计" });

    fireEvent.click(statistics);

    expect(statistics.getAttribute("aria-current")).toBe("page");
    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("点新增记录后立刻取消其他导航的选中状态", () => {
    mockedPathname = "/transactions";
    const { container } = renderBottomNavigationBar();

    fireEvent.click(within(container).getByLabelText("新增记录"));

    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("点击被拦下（例如未保存确认）时保持原来的选中状态", () => {
    mockedPathname = "/transactions";
    const { container } = renderBottomNavigationBar();
    const statistics = within(container).getByRole("link", { name: "统计" });
    statistics.addEventListener("click", (event) => event.preventDefault(), {
      capture: true,
    });

    fireEvent.click(statistics);

    expect(statistics.getAttribute("aria-current")).toBeNull();
    expect(
      within(container)
        .getByRole("link", { name: "明细" })
        .getAttribute("aria-current"),
    ).toBe("page");
  });

  it("地址变了之后按实际地址判断选中状态", () => {
    mockedPathname = "/transactions";
    const { container, rerender } = renderBottomNavigationBar();
    fireEvent.click(within(container).getByRole("link", { name: "统计" }));

    mockedPathname = "/dashboard";
    rerender(<BottomNavigationBar />);

    expect(
      within(container)
        .getByRole("link", { name: "首页" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      within(container)
        .getByRole("link", { name: "统计" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });
});
