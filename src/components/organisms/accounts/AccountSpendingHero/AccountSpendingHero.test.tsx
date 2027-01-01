import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { bankAccountFixture } from "test/mocks/accounts";
import { createSpendingSummary } from "test/mocks/spending";

import { AccountSpendingHero } from "./AccountSpendingHero";

describe("AccountSpendingHero", () => {
  it("显示类型、持有人、当前余额与本月支出 / 本月收入 / 笔数", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-29T03:00:00.000Z"));
    try {
      render(
        <AccountSpendingHero
          account={bankAccountFixture}
          editHref="/accounts/a-1/edit"
          summary={createSpendingSummary()}
        />,
      );
    } finally {
      vi.useRealTimers();
    }

    expect(
      screen.getByRole("heading", { name: "三菱UFJ银行" }),
    ).toBeInTheDocument();
    expect(screen.getByText("银行卡")).toBeInTheDocument();
    expect(
      screen.getByText(bankAccountFixture.holders[0]!.display_name),
    ).toBeInTheDocument();
    expect(screen.getByText("当前余额")).toBeInTheDocument();
    expect(screen.getByText("¥85,000")).toBeInTheDocument();
    expect(screen.getByText("本月支出")).toBeInTheDocument();
    expect(screen.getByText("¥7,880")).toBeInTheDocument();
    expect(screen.getByText("312 笔")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "编辑三菱UFJ银行" }),
    ).toHaveAttribute("href", "/accounts/a-1/edit");
  });
});
