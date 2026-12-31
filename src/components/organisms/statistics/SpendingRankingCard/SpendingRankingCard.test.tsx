import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SpendingRankingCard } from "./SpendingRankingCard";

describe("SpendingRankingCard", () => {
  it("默认看分类排行，切到商家；点一项进详情并带返回目标", () => {
    render(
      <SpendingRankingCard
        categoryRanking={[
          {
            amount: "800",
            iconName: "bento",
            id: "c-1",
            name: "午餐",
            transactionCount: 2,
          },
        ]}
        currency="JPY"
        merchantRanking={[
          {
            amount: "600",
            iconUrl: null,
            id: "m-1",
            name: "吉野家",
            transactionCount: 1,
          },
        ]}
        returnTo="/accounts/a-1"
        total="800"
      />,
    );

    expect(screen.getByRole("link", { name: /午餐/ })).toHaveAttribute(
      "href",
      "/categories/c-1?returnTo=%2Faccounts%2Fa-1",
    );

    fireEvent.click(screen.getByRole("button", { name: "商家" }));

    expect(screen.getByRole("link", { name: /吉野家/ })).toHaveAttribute(
      "href",
      "/merchants/m-1?returnTo=%2Faccounts%2Fa-1",
    );
  });
});
