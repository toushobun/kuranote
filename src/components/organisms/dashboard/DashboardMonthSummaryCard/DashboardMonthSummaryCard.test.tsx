import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createDashboardAccountSummary } from "@/test/mocks/dashboard";

import { DashboardMonthSummaryCard } from "./DashboardMonthSummaryCard";

describe("DashboardMonthSummaryCard", () => {
  it("显示账户余额汇总", () => {
    render(
      <DashboardMonthSummaryCard
        accounts={[createDashboardAccountSummary()]}
        hasLedger
        monthLabel="2026年5月"
      />,
    );

    expect(screen.getByText("2026年5月")).toBeTruthy();
    expect(screen.getByText("账户余额")).toBeTruthy();
    expect(screen.getByText("现金钱包")).toBeTruthy();
    expect(screen.getByText("¥2,580")).toBeTruthy();
  });

  it("点账户整行进入账户详情页，返回回首页", () => {
    render(
      <DashboardMonthSummaryCard
        accounts={[createDashboardAccountSummary()]}
        hasLedger
        monthLabel="2026年5月"
      />,
    );

    const link = screen.getByRole("link", { name: /现金钱包/ });
    const href = new URL(link.getAttribute("href") ?? "", "http://localhost");
    expect(href.pathname).toBe(
      `/accounts/${createDashboardAccountSummary().id}`,
    );
    expect(href.searchParams.get("returnTo")).toBe("/dashboard");
  });

  it("每个账户显示对应的账户类型图标", () => {
    const { container } = render(
      <DashboardMonthSummaryCard
        accounts={[
          createDashboardAccountSummary({
            id: "00000000-0000-4000-8000-000000008002",
            name: "银行卡",
            type: "bank",
          }),
          createDashboardAccountSummary(),
        ]}
        hasLedger
        monthLabel="2026年5月"
      />,
    );

    const icons = container.querySelectorAll("img[data-account-type]");
    expect(
      [...icons].map((icon) => icon.getAttribute("data-account-type")),
    ).toEqual(["bank", "cash"]);
  });

  it("无账本时显示创建账本入口并保留插图位", () => {
    const onCreateLedger = vi.fn();
    render(
      <DashboardMonthSummaryCard
        accounts={[]}
        hasLedger={false}
        monthLabel="2026年5月"
        onCreateLedger={onCreateLedger}
      />,
    );

    expect(screen.getByText("等待创建账本")).toBeTruthy();
    expect(screen.getByText("还没有账本，暂时无法显示账户余额")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "创建第一个账本" }));
    expect(onCreateLedger).toHaveBeenCalledTimes(1);
    expect(
      screen.getByTestId("dashboard-no-ledger-account-illustration-slot"),
    ).toBeTruthy();
  });
});
