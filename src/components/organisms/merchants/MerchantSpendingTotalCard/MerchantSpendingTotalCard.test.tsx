import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMerchantSpendingTotal } from "test/mocks/merchantSpending";
import { navigationLocationMock } from "test/mocks/navigation";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

import { MerchantSpendingTotalCard } from "./MerchantSpendingTotalCard";

const merchant = { iconUrl: null, id: "m-1", name: "7-Eleven" };

describe("MerchantSpendingTotalCard", () => {
  beforeEach(() => {
    navigationLocationMock.searchParams = new URLSearchParams("merchant=m-1");
  });
  afterEach(() => {
    navigationLocationMock.searchParams = new URLSearchParams();
  });

  it("显示合计与笔数，点进商家详情并带上当前页面作为返回目标", () => {
    render(
      <MerchantSpendingTotalCard
        merchant={merchant}
        total={createMerchantSpendingTotal({ merchantId: "m-1" })}
      />,
    );

    expect(screen.getByText("¥340,028")).toBeInTheDocument();
    expect(screen.getByText("312 笔")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "7-Eleven的消费详情" }),
    ).toHaveAttribute(
      "href",
      "/merchants/m-1?returnTo=%2Ftransactions%3Fmerchant%3Dm-1",
    );
  });

  it("只有收入的商家显示收入合计", () => {
    render(
      <MerchantSpendingTotalCard
        merchant={merchant}
        total={createMerchantSpendingTotal({
          expense: "0",
          income: "300000",
        })}
      />,
    );

    expect(screen.getByText("¥300,000")).toBeInTheDocument();
  });
});
