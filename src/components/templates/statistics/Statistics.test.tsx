import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  emptyStatisticsViewFixture,
  statisticsViewFixture,
} from "test/statisticsView";
import { UserThemeProvider } from "theme/UserThemeProvider";
import type { StatisticsViewData } from "types/statistics";

import {
  StatisticsLoadingFlowTabs,
  StatisticsPageHeader,
  StatisticsTemplate,
} from "./Statistics";

const searchParamsMock = vi.hoisted(() => ({
  current: new URLSearchParams(),
}));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useSearchParams: () => searchParamsMock.current,
}));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

function renderStatistics(view: StatisticsViewData = statisticsViewFixture) {
  return render(
    <UserThemeProvider>
      <StatisticsTemplate {...view} />
    </UserThemeProvider>,
  );
}

describe("StatisticsTemplate", () => {
  it("显示标题与月份切换链接", () => {
    renderStatistics();

    expect(screen.getByRole("heading", { name: "统计" })).toBeInTheDocument();
    expect(screen.getByText("2026年12月")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "上个月" }).getAttribute("href"),
    ).toBe("/statistics?month=2026-11");
    expect(
      screen.getByRole("link", { name: "下个月" }).getAttribute("href"),
    ).toBe("/statistics?month=2027-01");
  });

  it("默认显示支出：本月支出、比上月、收入 / 结余 / 日均支出", () => {
    renderStatistics();

    const totalHeading = screen.getByRole("heading", { name: "本月支出" });
    expect(
      within(totalHeading.parentElement!).getByText("¥189,000"),
    ).toBeInTheDocument();
    expect(screen.getByText("比上月 ↓8%")).toBeInTheDocument();
    expect(screen.getByText("¥320,000")).toBeInTheDocument();
    expect(screen.getByText("¥131,000")).toBeInTheDocument();
    // 189000 / 22 天
    expect(screen.getByText("日均支出")).toBeInTheDocument();
    expect(screen.getByText("¥8,591")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "每日支出趋势，最多的是 9 日 ¥26,800" }),
    ).toBeInTheDocument();
  });

  it("显示分类占比与排行，排行可切换到商家", async () => {
    const user = userEvent.setup();
    renderStatistics();

    expect(
      screen.getByRole("heading", { name: "分类占比" }),
    ).toBeInTheDocument();
    expect(screen.getByText("总支出")).toBeInTheDocument();
    expect(screen.getByText("食费 / 买菜")).toBeInTheDocument();
    expect(screen.queryByText("业务超市")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "商家" }));

    expect(screen.getByText("业务超市")).toBeInTheDocument();
    expect(screen.queryByText("食费 / 买菜")).not.toBeInTheDocument();
  });

  it("点排行进明细前按返回网址记下滚动位置", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "scrollY", "get").mockReturnValue(820);
    renderStatistics();
    await user.click(screen.getByRole("button", { name: "商家" }));

    const link = screen.getByRole("link", { name: /业务超市/ });
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);

    expect(
      sessionStorage.getItem(
        "kuranote:return-scroll:/statistics?month=2026-12&ranking=merchant",
      ),
    ).toBe("820");
  });

  it("切换到收入后显示收入的合计、趋势与排行", async () => {
    const user = userEvent.setup();
    renderStatistics();

    await user.click(screen.getByRole("button", { name: "收入" }));

    expect(
      screen.getByRole("heading", { name: "本月收入" }),
    ).toBeInTheDocument();
    expect(screen.getByText("日均收入")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "每日收入趋势" }),
    ).toBeInTheDocument();
    expect(screen.getByText("总收入")).toBeInTheDocument();
    expect(screen.getAllByText("工资").length).toBeGreaterThan(0);
  });

  it("缺少汇率时显示未换算记录数量", () => {
    renderStatistics({
      ...statisticsViewFixture,
      summary: { ...statisticsViewFixture.summary, missingRateCount: 2 },
    });

    expect(screen.getByText("有 2 笔外币记录暂无汇率")).toBeInTheDocument();
  });

  it("没有排行数据时显示空状态，不显示环形图", () => {
    const { container } = renderStatistics(emptyStatisticsViewFixture);

    expect(within(container).getByText("暂无统计数据")).toBeInTheDocument();
    expect(
      within(container).getByText("这个月还没有支出记录。"),
    ).toBeInTheDocument();
    expect(
      within(container).queryByRole("heading", { name: "分类占比" }),
    ).not.toBeInTheDocument();
  });
});

describe("统计页加载画面", () => {
  it("月份还没读到：箭头按钮照常显示，不带链接", () => {
    render(<StatisticsPageHeader />);

    expect(screen.getByRole("heading", { name: "统计" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "上个月" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "下个月" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("支出 / 收入按网址里的收支方向显示", () => {
    searchParamsMock.current = new URLSearchParams("flow=income");
    render(<StatisticsLoadingFlowTabs />);

    expect(screen.getByRole("button", { name: "收入" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    searchParamsMock.current = new URLSearchParams();
  });
});
