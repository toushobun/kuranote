import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { StatisticsRankingCard } from "./StatisticsRankingCard";

afterEach(() => {
  cleanup();
});

const categoryRanking = [
  {
    amount: "300",
    iconName: "dining",
    id: "c1",
    name: "外食",
    parentName: "食费",
    transactionCount: 2,
  },
  {
    amount: "100",
    iconName: null,
    id: "c2",
    name: "日用品",
    parentName: null,
    transactionCount: 1,
  },
];

function renderCard(
  merchantRanking = [
    {
      amount: "250",
      iconUrl: null,
      id: "m1",
      name: "超市",
      transactionCount: 3,
    },
  ],
) {
  return render(
    <StatisticsRankingCard
      categoryRanking={categoryRanking}
      currency="JPY"
      emptyDescription="这个月还没有支出记录。"
      merchantRanking={merchantRanking}
      total="1000"
    />,
  );
}

describe("StatisticsRankingCard", () => {
  it("分类占比以分类合计为分母，名称带大分类", () => {
    renderCard();

    expect(screen.getByText("食费 / 外食")).toBeInTheDocument();
    expect(screen.getByText("2 笔")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "外食 75%" }),
    ).toHaveAttribute("aria-valuenow", "75");
  });

  it("商家占比以收支合计为分母", async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole("button", { name: "商家" }));

    expect(
      screen.getByRole("progressbar", { name: "超市 25%" }),
    ).toBeInTheDocument();
  });

  it("当前排行没有数据时显示说明", async () => {
    const user = userEvent.setup();
    renderCard([]);

    await user.click(screen.getByRole("button", { name: "商家" }));

    expect(screen.getByText("这个月还没有支出记录。")).toBeInTheDocument();
  });
});
