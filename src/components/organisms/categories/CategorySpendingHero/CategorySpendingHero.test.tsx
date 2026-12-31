import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { categoryMergeTree } from "organisms/categories/CategoryMergeSection/categoryMergeFixtures";
import { createSpendingSummary } from "test/mocks/spending";

import { CategorySpendingHero } from "./CategorySpendingHero";

const dining = categoryMergeTree[0];
const lunch = { ...dining.children[1], children: [] };

describe("CategorySpendingHero", () => {
  it("大分类显示小分类数与累计支出，能编辑时铅笔进编辑", () => {
    render(
      <CategorySpendingHero
        category={dining}
        editHref="/categories?edit=x"
        summary={createSpendingSummary()}
      />,
    );

    expect(screen.getByRole("heading", { name: "餐饮" })).toBeInTheDocument();
    expect(screen.getByText("3 个小分类")).toBeInTheDocument();
    expect(screen.getByText("累计支出")).toBeInTheDocument();
    expect(screen.getByText("¥340,028")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "编辑餐饮" })).toHaveAttribute(
      "href",
      "/categories?edit=x",
    );
  });

  it("小分类显示所属大分类链接；收入分类显示累计收入", () => {
    render(
      <CategorySpendingHero
        category={lunch}
        parentHref="/categories/p-1"
        parentName="餐饮"
        summary={createSpendingSummary({ expense: "0", income: "5000" })}
      />,
    );

    expect(screen.getByRole("link", { name: "餐饮 ›" })).toHaveAttribute(
      "href",
      "/categories/p-1",
    );
    expect(screen.getByText("累计收入")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "编辑午餐" }),
    ).not.toBeInTheDocument();
  });
});
