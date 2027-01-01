import { useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CandidateMonthSelector } from "./CandidateMonthSelector";
import {
  changeCandidateMonth,
  currentTokyoCandidateMonth,
} from "./candidateMonth";

import {
  BackLayerScope,
  useBackLayer,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { createUnsavedChangesCoordinator } from "providers/UnsavedChangesGuardProvider/unsavedChangesCoordinator";
import { createGuardHistoryPort } from "test/guardHistory";

const guardContext = vi.hoisted(() => ({
  coordinator: null as ReturnType<
    typeof createUnsavedChangesCoordinator
  > | null,
}));
vi.mock(
  "providers/UnsavedChangesGuardProvider/UnsavedChangesGuardProvider",
  () => ({
    useOptionalUnsavedChangesCoordinator: () => guardContext.coordinator,
  }),
);

function DrawerHarness({ onClose }: { onClose: () => void }) {
  useBackLayer(true, onClose);
  return <MonthHarness initialMonth="2026-11" />;
}

function MonthHarness({
  initialMonth,
  searching = false,
}: {
  initialMonth: string | null;
  searching?: boolean;
}) {
  const [month, setMonth] = useState(initialMonth);
  return (
    <CandidateMonthSelector
      month={month}
      searching={searching}
      onChange={setMonth}
    />
  );
}

function mockPickerGeometry() {
  const thisYear = Number(currentTokyoCandidateMonth().slice(0, 4));
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(
    function (this: HTMLElement) {
      const value = this.dataset.pickerValue;
      if (value === undefined) return 0;
      const number = Number(value);
      return 80 + (number >= 1000 ? thisYear - number : number) * 40;
    },
  );
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(200);
}

// 今天所在年份的 8 月在 1～7 月时还不能选，需要选 8 月的用例把今天固定在 12 月。
function useDecemberToday() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-15T03:00:00Z"));
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  guardContext.coordinator = null;
});

describe("CandidateMonthSelector", () => {
  it("返回只关闭年月滚轮，保留外层抽屉和原月份", async () => {
    const browser = createGuardHistoryPort();
    const coordinator = createUnsavedChangesCoordinator(
      browser.port,
      "候选月份测试",
    );
    guardContext.coordinator = coordinator;
    browser.onPop(() =>
      coordinator.handlePopState(new PopStateEvent("popstate")),
    );
    const closeDrawer = vi.fn();
    render(
      <BackLayerScope level={1}>
        <DrawerHarness onClose={closeDrawer} />
      </BackLayerScope>,
    );
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));
    fireEvent.click(screen.getByRole("button", { name: "选择 8 月" }));
    await act(async () => {
      await browser.flush();
    });
    await act(async () => {
      browser.port.go(-1);
      await browser.flush();
    });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(closeDrawer).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      "2026年11月",
    );
    await act(async () => {
      browser.port.go(-1);
      await browser.flush();
    });
    expect(closeDrawer).toHaveBeenCalledOnce();
  });

  it("打开时直接定位到选中年月，不等待弹窗动画完成", () => {
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(500);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(200);

    render(<MonthHarness initialMonth="2026-11" />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));

    for (const label of ["选择 2026 年", "选择 11 月"]) {
      const selected = screen.getByRole("button", { name: label });
      const column = selected.parentElement!;
      expect(column.scrollTop).toBe(420);
      expect(column.scrollTop + column.clientHeight / 2).toBe(
        selected.offsetTop + selected.offsetHeight / 2,
      );
    }
  });

  it("滑动结束事件尚未触发时，确定读取滚轮中间显示的月份", async () => {
    useDecemberToday();
    mockPickerGeometry();
    // 用去年 12 月：本年只显示到本月，1～7 月时本年没有 8 月。
    const lastYear = Number(currentTokyoCandidateMonth().slice(0, 4)) - 1;
    render(<MonthHarness initialMonth={`${lastYear}-12`} />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));

    const monthColumn = screen.getByRole("button", {
      name: "选择 8 月",
    }).parentElement!;
    monthColumn.scrollTop = 280;
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      `${lastYear}年8月`,
    );
  });

  it("点击月份不发起平滑滚动，避免紧接滑动受到滚动锁影响", () => {
    useDecemberToday();
    mockPickerGeometry();
    const lastYear = Number(currentTokyoCandidateMonth().slice(0, 4)) - 1;
    render(<MonthHarness initialMonth={`${lastYear}-12`} />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));

    const monthColumn = screen.getByRole("button", {
      name: "选择 8 月",
    }).parentElement!;
    const scrollTo = vi.fn();
    Object.defineProperty(monthColumn, "scrollTo", {
      configurable: true,
      value: scrollTo,
    });

    fireEvent.click(screen.getByRole("button", { name: "选择 8 月" }));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("默认月份的下一月箭头不可点击，上一月可切换", () => {
    const thisMonth = currentTokyoCandidateMonth();
    render(<MonthHarness initialMonth={thisMonth} />);
    expect(screen.getByRole("button", { name: "下个月" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "上个月" }));
    const previousMonth = changeCandidateMonth(thisMonth, -1);
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      `${Number(previousMonth.slice(0, 4))}年${Number(previousMonth.slice(5))}月`,
    );
    expect(screen.getByRole("button", { name: "下个月" })).not.toBeDisabled();
  });

  it("选当前年时自动把尚未到来的月份收敛为本月", async () => {
    const current = currentTokyoCandidateMonth();
    const thisYear = Number(current.slice(0, 4));
    render(<MonthHarness initialMonth={`${thisYear - 1}-12`} />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));
    fireEvent.click(
      screen.getByRole("button", { name: `选择 ${thisYear} 年` }),
    );
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      `${thisYear}年${Number(current.slice(5))}月`,
    );
  });

  it("本年只显示到本月，往年可以选到十二月", async () => {
    const current = currentTokyoCandidateMonth();
    const thisYear = Number(current.slice(0, 4));
    const monthNumber = Number(current.slice(5));
    if (monthNumber === 12) return;
    render(<MonthHarness initialMonth={current} />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));
    expect(
      screen.queryByRole("button", { name: `选择 ${monthNumber + 1} 月` }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: `选择 ${thisYear - 1} 年` }),
    );
    expect(
      screen.getByRole("button", { name: "选择 12 月" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "选择 12 月" }));
    fireEvent.click(
      screen.getByRole("button", { name: `选择 ${thisYear} 年` }),
    );
    expect(
      screen.queryByRole("button", { name: "选择 12 月" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      `${thisYear}年${monthNumber}月`,
    );
  });

  it("滚轮只有确定后才应用新月份，关闭相当于取消", async () => {
    render(<MonthHarness initialMonth="2026-09" />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));
    expect(screen.queryByText("全部月份")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "选择 8 月" }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      "2026年9月",
    );
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));
    fireEvent.click(screen.getByRole("button", { name: "选择 8 月" }));
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      "2026年8月",
    );
  });

  it("搜索全部月份打开时年份停在全部月份，月份列为空，直接确定保持不变", async () => {
    render(<MonthHarness searching initialMonth={null} />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));
    const allMonths = screen.getByRole("button", { name: "全部月份" });
    expect(allMonths).toHaveAttribute("data-picker-value", "-1");
    expect(allMonths).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.queryByRole("button", { name: "选择 11 月" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      "全部月份",
    );
  });

  it("搜索全部月份时隐藏箭头，选年月后应用筛选，清除后还原全部", async () => {
    render(<MonthHarness searching initialMonth={null} />);
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      "全部月份",
    );
    expect(
      screen.queryByRole("button", { name: "上个月" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "下个月" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));
    expect(
      screen.getByRole("button", { name: "全部月份" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "选择 2026 年" }));
    expect(
      screen.getByRole("button", { name: "选择 8 月" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "选择 8 月" }));
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));

    const clearMonth = await screen.findByRole("button", {
      name: "搜索全部月份",
    });
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      "2026年8月",
    );
    fireEvent.click(clearMonth);
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      "全部月份",
    );
  });

  it("从全部月份快速滑到年份时，不用不可见的默认月份直接提交", async () => {
    mockPickerGeometry();
    const thisYear = Number(currentTokyoCandidateMonth().slice(0, 4));
    render(<MonthHarness searching initialMonth={null} />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));

    const yearColumn = screen.getByRole("button", {
      name: `选择 ${thisYear - 1} 年`,
    }).parentElement!;
    yearColumn.scrollTop = 40;
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "选择 8 月" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "选择 8 月" }));
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      `${thisYear - 1}年8月`,
    );
  });

  it("快速切到当前年时，先显示收紧后的月份再允许确认", async () => {
    mockPickerGeometry();
    const current = currentTokyoCandidateMonth();
    const thisYear = Number(current.slice(0, 4));
    if (Number(current.slice(5)) === 12) return;
    render(<MonthHarness initialMonth={`${thisYear - 1}-12`} />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));

    const yearColumn = screen.getByRole("button", {
      name: `选择 ${thisYear} 年`,
    }).parentElement!;
    yearColumn.scrollTop = 0;
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "选择 12 月" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "确定年月" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "选择月份" })).toHaveTextContent(
      `${thisYear}年${Number(current.slice(5))}月`,
    );
  });

  it("平时年份列不显示全部月份", () => {
    render(<MonthHarness initialMonth="2026-09" />);
    fireEvent.click(screen.getByRole("button", { name: "选择月份" }));
    expect(
      screen.queryByRole("button", { name: "全部月份" }),
    ).not.toBeInTheDocument();
  });
});
