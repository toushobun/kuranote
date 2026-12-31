import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createMerchantRow } from "test/mocks/merchants";
import { createSpendingSummary } from "test/mocks/spending";

import { MerchantSpendingHero } from "./MerchantSpendingHero";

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

describe("MerchantSpendingHero", () => {
  it("显示名称、分类、累计支出与笔数 / 月均，能编辑时右上角有铅笔", () => {
    render(
      <MerchantSpendingHero
        editHref="/merchants/m-1/edit?returnTo=%2Fmerchants%2Fm-1"
        merchant={merchant}
        summary={createSpendingSummary()}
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

  it("只有收入的商家显示累计收入", () => {
    render(
      <MerchantSpendingHero
        merchant={merchant}
        summary={createSpendingSummary({ expense: "0", income: "300000" })}
      />,
    );

    expect(screen.getByText("累计收入")).toBeInTheDocument();
    expect(screen.getByText("¥300,000")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
