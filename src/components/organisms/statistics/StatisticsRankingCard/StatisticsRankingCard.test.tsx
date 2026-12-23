import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import type { StatisticsRankingKind } from "config/statisticsMessages";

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
  function StatefulCard() {
    const [kind, setKind] = useState<StatisticsRankingKind>("category");
    return (
      <StatisticsRankingCard
        categoryRanking={categoryRanking}
        currency="JPY"
        emptyDescription="这个月还没有支出记录。"
        itemHref={(itemKind, itemId) => `/transactions?${itemKind}=${itemId}`}
        kind={kind}
        merchantRanking={merchantRanking}
        onKindChange={setKind}
        total="1000"
      />
    );
  }
  return render(<StatefulCard />);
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

  it("每一项链接到对应的明细（#1337）", async () => {
    const user = userEvent.setup();
    renderCard();

    expect(screen.getByRole("link", { name: /食费 \/ 外食/ })).toHaveAttribute(
      "href",
      "/transactions?category=c1",
    );
    await user.click(screen.getByRole("button", { name: "商家" }));
    expect(screen.getByRole("link", { name: /超市/ })).toHaveAttribute(
      "href",
      "/transactions?merchant=m1",
    );
  });

  it("当前排行没有数据时显示说明", async () => {
    const user = userEvent.setup();
    renderCard([]);

    await user.click(screen.getByRole("button", { name: "商家" }));

    expect(screen.getByText("这个月还没有支出记录。")).toBeInTheDocument();
  });
});
