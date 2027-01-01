import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SpendingHeroCard } from "./SpendingHeroCard";

const metrics = [
  { label: "笔数", value: "312 笔" },
  { label: "月均", value: "¥15,456" },
  { label: "最近一次", value: "—" },
];

function renderCard(props: Partial<Parameters<typeof SpendingHeroCard>[0]>) {
  return render(
    <SpendingHeroCard
      amount="¥340,028"
      amountColor="green"
      leading={<span data-testid="leading" />}
      metrics={metrics}
      name="午餐"
      totalLabel="累计支出"
      {...props}
    />,
  );
}

describe("SpendingHeroCard", () => {
  it("显示名称、小标签、大字金额与小指标；带网址的小标签是链接", () => {
    renderCard({
      tags: [
        { href: "/categories/p-1", id: "parent", label: "餐饮" },
        { id: "count", label: "4 个小分类" },
      ],
    });

    expect(screen.getByRole("heading", { name: "午餐" })).toBeInTheDocument();
    expect(screen.getByTestId("leading")).toBeInTheDocument();
    expect(screen.getByText("累计支出")).toBeInTheDocument();
    expect(screen.getByText("¥340,028")).toBeInTheDocument();
    expect(screen.getByText("312 笔")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "餐饮 ›" })).toHaveAttribute(
      "href",
      "/categories/p-1",
    );
    expect(screen.getByText("4 个小分类")).not.toHaveAttribute("href");
  });

  it("能编辑时右上角铅笔进编辑页，不能编辑时没有铅笔", () => {
    const { unmount } = renderCard({ editHref: "/accounts/a-1/edit" });

    expect(screen.getByRole("link", { name: "编辑午餐" })).toHaveAttribute(
      "href",
      "/accounts/a-1/edit",
    );

    unmount();
    renderCard({});
    expect(
      screen.queryByRole("link", { name: "编辑午餐" }),
    ).not.toBeInTheDocument();
  });
});
