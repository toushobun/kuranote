import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createMerchantRow } from "test/mocks/merchants";
import { createMerchantSpendingSummary } from "test/mocks/merchantSpending";

import { MerchantSpendingHeroCard } from "./MerchantSpendingHeroCard";

const merchant = createMerchantRow({
  display_name: "7-Eleven",
  tags: [
    {
      icon: "store",
      id: "tag-1",
      merchant_count: 1,
      name: "便利店",
      sort_order: 1,
    },
  ],
});

describe("MerchantSpendingHeroCard", () => {
  it("显示名称、分类、累计支出与笔数 / 月均，能编辑时右上角有铅笔", () => {
    render(
      <MerchantSpendingHeroCard
        editHref="/merchants/m-1/edit?returnTo=%2Fmerchants%2Fm-1"
        flow="expense"
        merchant={merchant}
        summary={createMerchantSpendingSummary()}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "7-Eleven" }),
    ).toBeInTheDocument();
    expect(screen.getByText("便利店")).toBeInTheDocument();
    expect(screen.getByText("累计支出")).toBeInTheDocument();
    expect(screen.getByText("¥340,028")).toBeInTheDocument();
    expect(screen.getByText("312 笔")).toBeInTheDocument();
    // 340028 ÷ 22 个月。
    expect(screen.getByText("¥15,456")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "编辑7-Eleven" })).toHaveAttribute(
      "href",
      "/merchants/m-1/edit?returnTo=%2Fmerchants%2Fm-1",
    );
  });

  it("不能编辑时没有铅笔；没有记录时月均与最近一次显示 —", () => {
    render(
      <MerchantSpendingHeroCard
        flow="expense"
        merchant={merchant}
        summary={createMerchantSpendingSummary({
          expense: "0",
          latestTransactionAt: null,
          monthSpan: 0,
          transactionCount: 0,
        })}
      />,
    );

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });
});
