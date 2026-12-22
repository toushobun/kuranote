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

  it("账户有图标时显示账户头像图片，没有时显示名称文字", () => {
    const { container } = render(
      <DashboardMonthSummaryCard
        accounts={[
          createDashboardAccountSummary({
            iconUrl: "https://example.com/bank.png",
            id: "00000000-0000-4000-8000-000000008002",
            name: "银行卡",
          }),
          createDashboardAccountSummary(),
        ]}
        hasLedger
        monthLabel="2026年5月"
      />,
    );

    const avatars = container.querySelectorAll(".EntityAvatar-root");
    expect(avatars).toHaveLength(2);
    expect(avatars[0].querySelector(".EntityAvatar-image")).toHaveAttribute(
      "src",
      "https://example.com/bank.png",
    );
    expect(avatars[1].querySelector(".EntityAvatar-image")).toBeNull();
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
