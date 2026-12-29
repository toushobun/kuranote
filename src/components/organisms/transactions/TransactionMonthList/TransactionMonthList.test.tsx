import {
  cleanup,
  fireEvent,
  render,
  screen,
  act,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ignoreEntityAvatarText } from "test/entityAvatar";
import { navigationLocationMock } from "test/mocks/navigation";

import type {
  TransactionDateGroup,
  TransactionGroupPage,
  TransactionGroupSummaryItem,
  TransactionListItem,
  TransactionMonthPage,
  TransactionTimeGroupViewData,
} from "types/transactions";

import { sharedPaymentCategoryGroupRowItems } from "molecules/transactions/transactionRowSharedPayment.testUtils";

import {
  TransactionMonthList,
  transactionGroupCollapseDuration,
} from "./TransactionMonthList";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

const stableDateLabelTestTime = new Date("2026-06-20T03:00:00.000Z");

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  navigationLocationMock.searchParams = new URLSearchParams();
});

function createGroup(
  overrides: Partial<TransactionGroupSummaryItem>,
): TransactionGroupSummaryItem {
  return {
    id: "month:2026-06",
    key: "2026-06",
    label: "2026年6月",
    summary: {
      balance: "262090",
      currency: "JPY",
      expense: "4240",
      income: "266330",
    },
    transactionCount: 1,
    ...overrides,
  };
}

function createItem(
  overrides: Partial<TransactionListItem>,
): TransactionListItem {
  return {
    account_currency: "JPY",
    account_name: "现金",
    amount: "1200",
    converted_amount: overrides.amount ?? "1200",
    categoryItems: [
      {
        amount: "1200",
        categoryName: "午餐",
        categoryType: "expense",
        parentCategoryName: "饮食",
      },
    ],
    created_at: "2026-06-01T09:00:00.000Z",
    id: "transaction-1",
    merchant_icon_url: null,
    merchant_name: "便利店",
    note: null,
    recorder_name: "成员",
    transaction_at: "2026-06-01T09:00:00.000Z",
    type: "expense",
    ...overrides,
  };
}

function createDateGroup(
  overrides: Partial<TransactionDateGroup>,
): TransactionDateGroup {
  return {
    date: "2026-06-01",
    items: [createItem({})],
    label: "1日（周一）",
    summary: {
      balance: "-1200",
      currency: "JPY",
      expense: "1200",
      income: "0",
    },
    ...overrides,
  };
}

const emptyGroupPage: TransactionGroupPage = {
  groupBy: "month",
  groups: [],
  nextOffset: null,
};

const juneGroup = createGroup({ id: "month:2026-06", key: "2026-06" });
const mayGroup = createGroup({
  id: "month:2026-05",
  key: "2026-05",
  label: "2026年5月",
  summary: {
    balance: "-262090",
    currency: "JPY",
    expense: "266330",
    income: "4240",
  },
});
const juneDateGroups = [createDateGroup({})];
const mayDateGroups = [
  createDateGroup({
    date: "2026-05-02",
    items: [
      createItem({
        id: "transaction-2",
        merchant_name: "超市",
        transaction_at: "2026-05-02T10:00:00.000Z",
      }),
    ],
    label: "2日（周六）",
  }),
];

function createView(
  overrides: Partial<TransactionTimeGroupViewData> = {},
): TransactionTimeGroupViewData {
  return {
    groupBy: "month",
    groups: [juneGroup, mayGroup],
    initialDateGroupsByGroupId: {
      [juneGroup.id]: juneDateGroups,
    },
    initialExpandedGroupId: juneGroup.id,
    initialNextItemOffsetByGroupId: {
      [juneGroup.id]: null,
    },
    nextOffset: null,
    ...overrides,
  };
}

type IntersectionObserverCallback = (
  entries: IntersectionObserverEntry[],
) => void;

let capturedIntersectionCallbacks: IntersectionObserverCallback[] = [];

function setupIntersectionObserverMock() {
  capturedIntersectionCallbacks = [];

  class MockIntersectionObserver {
    constructor(callback: IntersectionObserverCallback) {
      capturedIntersectionCallbacks.push(callback);
    }
    disconnect() {}
    observe() {}
    unobserve() {}
  }

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
}

function triggerIntersection() {
  for (const cb of capturedIntersectionCallbacks) {
    cb([{ isIntersecting: true } as IntersectionObserverEntry]);
  }
}

describe("TransactionMonthList", () => {
  beforeEach(() => {
    setupIntersectionObserverMock();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("展开月份内容底部不追加空白且下月标题保留内边距", () => {
    const { container } = render(
      <TransactionMonthList timeGroupView={createView()} />,
    );

    const mayHeader = screen.getByText("2026年5月").closest('[role="button"]');
    const expandedContent = container.querySelector(
      ".MuiCollapse-wrapperInner > .MuiStack-root",
    );

    expect(expandedContent).toHaveStyle({ paddingTop: "9.6px" });
    expect(expandedContent).toHaveStyle({ paddingBottom: "0px" });
    expect(mayHeader).toHaveStyle({ paddingTop: "16px" });
  });

  describe("展开月份的标题滚动时吸顶", () => {
    function setupJuneGroupTop(top: number) {
      const scrollTo = vi.fn();
      vi.stubGlobal("scrollTo", scrollTo);
      vi.stubGlobal("scrollY", 1000);
      render(<TransactionMonthList timeGroupView={createView()} />);
      const juneHeader = screen
        .getByText("2026年6月")
        .closest<HTMLElement>('[role="button"]');
      if (!juneHeader?.parentElement) throw new Error("找不到 6 月标题");
      vi.spyOn(
        juneHeader.parentElement,
        "getBoundingClientRect",
      ).mockReturnValue({ top } as DOMRect);
      return { juneHeader, scrollTo };
    }

    it("月份标题吸顶在状态栏下方", () => {
      const { juneHeader } = setupJuneGroupTop(0);

      expect(juneHeader).toHaveStyle({ position: "sticky" });
    });

    it("吸顶时收起月份，画面停在该月份标题处", () => {
      const { juneHeader, scrollTo } = setupJuneGroupTop(-300);

      fireEvent.click(juneHeader);

      expect(scrollTo).toHaveBeenCalledWith({ top: 700 });
    });

    it("收起后页面变短、滚动位置超出底部时，滚回页面范围内", () => {
      vi.useFakeTimers();
      const { juneHeader, scrollTo } = setupJuneGroupTop(40);

      fireEvent.click(juneHeader);
      act(() => {
        vi.advanceTimersByTime(transactionGroupCollapseDuration + 50);
      });

      expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    });

    it("展开的月份标题贴顶时标记为吸顶，离开顶部后取消", () => {
      vi.useFakeTimers();
      const { juneHeader } = setupJuneGroupTop(0);
      const juneGroup = juneHeader.parentElement as HTMLElement;
      const rectSpy = vi.spyOn(juneGroup, "getBoundingClientRect");

      rectSpy.mockReturnValue({ bottom: 800, top: -300 } as DOMRect);
      act(() => {
        fireEvent.scroll(window);
        vi.runOnlyPendingTimers();
      });
      expect(juneHeader).toHaveAttribute("data-stuck");

      rectSpy.mockReturnValue({ bottom: 1100, top: 40 } as DOMRect);
      act(() => {
        fireEvent.scroll(window);
        vi.runOnlyPendingTimers();
      });
      expect(juneHeader).not.toHaveAttribute("data-stuck");
    });

    it("标题没有吸顶时收起月份，不改变滚动位置", () => {
      const { juneHeader, scrollTo } = setupJuneGroupTop(40);

      fireEvent.click(juneHeader);

      expect(scrollTo).not.toHaveBeenCalled();
    });
  });

  describe("从记录页返回时恢复浏览状态（#1279）", () => {
    it("收起默认月份、展开其他月份后重新进入，恢复同样的展开状态", async () => {
      const loadGroupItemsAction = vi.fn(async () => ({
        groups: mayDateGroups,
        nextOffset: null,
      }));
      const first = render(
        <TransactionMonthList
          loadGroupItemsAction={loadGroupItemsAction}
          timeGroupView={createView()}
        />,
      );
      fireEvent.click(screen.getByText("2026年6月"));
      fireEvent.click(screen.getByText("2026年5月"));
      await act(async () => {});
      first.unmount();
      loadGroupItemsAction.mockClear();

      render(
        <TransactionMonthList
          loadGroupItemsAction={loadGroupItemsAction}
          timeGroupView={createView()}
        />,
      );
      await act(async () => {});

      expect(loadGroupItemsAction).toHaveBeenCalledWith("2026-05", 0);
      expect(
        screen.getByText("超市", ignoreEntityAvatarText),
      ).toBeInTheDocument();
      // 恢复时不播放折叠动画，默认展开的月份直接收起。
      expect(screen.queryByText("便利店", ignoreEntityAvatarText)).toBeNull();
    });

    it("点进记录前记下滚动位置，返回后滚回去一次", async () => {
      const scrollTo = vi.fn();
      vi.stubGlobal("scrollTo", scrollTo);
      vi.stubGlobal("scrollY", 640);
      const first = render(
        <TransactionMonthList timeGroupView={createView()} />,
      );
      fireEvent.click(screen.getByText("便利店", ignoreEntityAvatarText));
      first.unmount();

      const second = render(
        <TransactionMonthList timeGroupView={createView()} />,
      );
      await act(async () => {});
      expect(scrollTo).toHaveBeenCalledWith({ top: 640 });
      second.unmount();

      scrollTo.mockClear();
      render(<TransactionMonthList timeGroupView={createView()} />);
      await act(async () => {});
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("筛选或搜索词不同的列表分开记录", () => {
      render(<TransactionMonthList timeGroupView={createView()} />);
      fireEvent.click(screen.getByText("2026年6月"));
      cleanup();

      navigationLocationMock.searchParams = new URLSearchParams({
        type: "expense",
      });
      render(<TransactionMonthList timeGroupView={createView()} />);

      expect(
        screen.getByText("便利店", ignoreEntityAvatarText),
      ).toBeInTheDocument();
    });
  });

  it("折叠动画使用固定时长且不随内容高度增长", () => {
    expect(transactionGroupCollapseDuration).toBe(280);
  });

  it("首次进入时默认展开第一条时间分组", () => {
    vi.useFakeTimers();
    vi.setSystemTime(stableDateLabelTestTime);

    render(
      <TransactionMonthList
        loadGroupItemsAction={async () => ({ groups: [], nextOffset: null })}
        loadMoreGroupsAction={async () => emptyGroupPage}
        timeGroupView={createView()}
      />,
    );

    expect(screen.getByText("2026年6月")).toBeInTheDocument();
    expect(screen.getByText("1日（周一）")).toBeInTheDocument();
    expect(screen.getByText("便利店")).toBeInTheDocument();
    expect(screen.queryByText("2日（周六）")).toBeNull();
  });

  it("月份头部显示两行金额摘要且隐藏流水数量", () => {
    render(
      <TransactionMonthList
        loadGroupItemsAction={async () => ({ groups: [], nextOffset: null })}
        loadMoreGroupsAction={async () => emptyGroupPage}
        timeGroupView={createView()}
      />,
    );

    expect(screen.getAllByText("结余")).toHaveLength(2);
    expect(screen.getByText("¥262,090")).toBeInTheDocument();
    expect(screen.getByText("-¥262,090")).toBeInTheDocument();
    expect(screen.getAllByText("收入")).toHaveLength(2);
    expect(screen.getAllByText("¥266,330")).toHaveLength(2);
    expect(screen.getAllByText("支出")).toHaveLength(2);
    expect(screen.getAllByText("¥4,240")).toHaveLength(2);
    expect(screen.queryByText("1 条流水")).toBeNull();
  });

  describe("共同支付提示", () => {
    // 筛选账户集合 + 按分类：组头带共同支付合计，展开的组内行主金额为命中明细全额。
    const inpatientGroup = createGroup({
      id: "category:inpatient",
      key: "inpatient",
      label: "住院费",
      sharedPayment: {
        recordCount: 1,
        recordTotalAmount: "120000",
      },
    });
    const sharedPaymentView = createView({
      groupBy: "category",
      groups: [
        inpatientGroup,
        createGroup({ id: "category:other", key: "other", label: "购物" }),
      ],
      initialDateGroupsByGroupId: {
        [inpatientGroup.id]: [
          createDateGroup({
            items: [createItem(sharedPaymentCategoryGroupRowItems.inpatient)],
          }),
        ],
      },
      initialExpandedGroupId: inpatientGroup.id,
      initialNextItemOffsetByGroupId: { [inpatientGroup.id]: null },
    });

    it("组内有共同支付记录时组头与行都只显示整笔，不显示份额", () => {
      render(<TransactionMonthList timeGroupView={sharedPaymentView} />);

      expect(
        screen.getByText("含多账户记录 1 笔 · 整笔 ¥120,000"),
      ).toBeInTheDocument();
      expect(screen.getByText("多账户 · 整笔 ¥120,000")).toBeInTheDocument();
      expect(screen.queryByText(/本账户/)).not.toBeInTheDocument();
    });
  });

  it("三位小数币种的月份摘要保留币种精度", () => {
    const kwdGroup = createGroup({
      id: "month:2026-07",
      key: "2026-07",
      label: "2026年7月",
      summary: {
        balance: "2.222",
        currency: "KWD",
        expense: "1.111",
        income: "3.333",
      },
    });

    render(
      <TransactionMonthList
        timeGroupView={createView({
          groups: [kwdGroup],
          initialDateGroupsByGroupId: { [kwdGroup.id]: [] },
          initialExpandedGroupId: kwdGroup.id,
          initialNextItemOffsetByGroupId: { [kwdGroup.id]: null },
        })}
      />,
    );

    expect(screen.getByText("KWD2.222")).toBeInTheDocument();
    expect(screen.getByText("KWD3.333")).toBeInTheDocument();
    expect(screen.getByText("KWD1.111")).toBeInTheDocument();
  });

  it("允许同时展开多个时间分组", async () => {
    const loadGroupItemsAction = vi.fn(
      async (groupKey: string): Promise<TransactionMonthPage> => ({
        groups: groupKey === "2026-05" ? mayDateGroups : [],
        nextOffset: null,
      }),
    );

    render(
      <TransactionMonthList
        loadGroupItemsAction={loadGroupItemsAction}
        loadMoreGroupsAction={async () => emptyGroupPage}
        timeGroupView={createView()}
      />,
    );

    fireEvent.click(screen.getByText("2026年5月"));

    expect(
      await screen.findByText("超市", ignoreEntityAvatarText),
    ).toBeInTheDocument();
    expect(screen.getByText("便利店")).toBeInTheDocument();
    expect(loadGroupItemsAction).toHaveBeenCalledWith("2026-05", 0);
  });

  describe("指定月份时展开并滚到该月", () => {
    it("已读到的月份直接展开、读取内容并滚动", async () => {
      const scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      const loadGroupItemsAction = vi.fn(
        async (groupKey: string): Promise<TransactionMonthPage> => ({
          groups: groupKey === "2026-05" ? mayDateGroups : [],
          nextOffset: null,
        }),
      );

      render(
        <TransactionMonthList
          focusRequest={{ groupKey: "2026-05", id: 1 }}
          loadGroupItemsAction={loadGroupItemsAction}
          loadMoreGroupsAction={async () => emptyGroupPage}
          timeGroupView={createView()}
        />,
      );

      expect(
        await screen.findByText("超市", ignoreEntityAvatarText),
      ).toBeInTheDocument();
      expect(loadGroupItemsAction).toHaveBeenCalledWith("2026-05", 0);
      await vi.waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    });

    it("还没读到的月份先继续读取分组", async () => {
      Element.prototype.scrollIntoView = vi.fn();
      const aprilGroup = createGroup({
        id: "month:2026-04",
        key: "2026-04",
        label: "2026年4月",
      });
      const loadMoreGroupsAction = vi.fn(
        async (): Promise<TransactionGroupPage> => ({
          groupBy: "month",
          groups: [aprilGroup],
          nextOffset: null,
        }),
      );
      const loadGroupItemsAction = vi.fn(
        async (): Promise<TransactionMonthPage> => ({
          groups: [],
          nextOffset: null,
        }),
      );

      render(
        <TransactionMonthList
          focusRequest={{ groupKey: "2026-04", id: 1 }}
          loadGroupItemsAction={loadGroupItemsAction}
          loadMoreGroupsAction={loadMoreGroupsAction}
          timeGroupView={createView({ nextOffset: 2 })}
        />,
      );

      expect(await screen.findByText("2026年4月")).toBeInTheDocument();
      expect(loadMoreGroupsAction).toHaveBeenCalledWith(2);
      await vi.waitFor(() =>
        expect(loadGroupItemsAction).toHaveBeenCalledWith("2026-04", 0),
      );
    });
  });

  it("sentinel 进入视口时调用 loadMoreGroupsAction 并追加新分组", async () => {
    const aprilGroup = createGroup({
      id: "month:2026-04",
      key: "2026-04",
      label: "2026年4月",
      summary: {
        balance: "0",
        currency: "JPY",
        expense: "0",
        income: "0",
      },
    });
    const loadMoreGroupsAction = vi.fn(
      async (): Promise<TransactionGroupPage> => ({
        groupBy: "month",
        groups: [aprilGroup],
        nextOffset: null,
      }),
    );

    render(
      <TransactionMonthList
        loadGroupItemsAction={async () => ({ groups: [], nextOffset: null })}
        loadMoreGroupsAction={loadMoreGroupsAction}
        timeGroupView={createView({ nextOffset: 2 })}
      />,
    );

    await act(async () => {
      triggerIntersection();
    });

    expect(loadMoreGroupsAction).toHaveBeenCalledWith(2);
    expect(await screen.findByText("2026年4月")).toBeInTheDocument();
  });

  it("展开尚未加载的分组时调用 loadGroupItemsAction(key, 0)", async () => {
    const loadGroupItemsAction = vi.fn(
      async (): Promise<TransactionMonthPage> => ({
        groups: [],
        nextOffset: null,
      }),
    );

    render(
      <TransactionMonthList
        loadGroupItemsAction={loadGroupItemsAction}
        loadMoreGroupsAction={async () => emptyGroupPage}
        timeGroupView={createView({
          initialDateGroupsByGroupId: {},
          initialExpandedGroupId: undefined,
        })}
      />,
    );

    fireEvent.click(screen.getByText("2026年6月"));

    expect(loadGroupItemsAction).toHaveBeenCalledWith("2026-06", 0);
  });

  it("展开分组读取中显示加载中转圈，不显示骨架", async () => {
    render(
      <TransactionMonthList
        loadGroupItemsAction={() => new Promise<TransactionMonthPage>(() => {})}
        loadMoreGroupsAction={async () => emptyGroupPage}
        timeGroupView={createView({
          initialDateGroupsByGroupId: {},
          initialExpandedGroupId: undefined,
        })}
      />,
    );

    fireEvent.click(screen.getByText("2026年6月"));

    expect(
      await screen.findByRole("progressbar", { name: "读取中…" }),
    ).toBeInTheDocument();
  });

  it("分组内流水加载失败时显示局部错误和重试按钮，点击重试再次调用", async () => {
    const loadGroupItemsAction = vi
      .fn()
      .mockRejectedValue(new Error("load error"));

    // 初始不展开，点击后触发加载（并失败）
    render(
      <TransactionMonthList
        loadGroupItemsAction={loadGroupItemsAction}
        loadMoreGroupsAction={async () => emptyGroupPage}
        timeGroupView={createView({
          initialDateGroupsByGroupId: {},
          initialExpandedGroupId: undefined,
        })}
      />,
    );

    fireEvent.click(screen.getByText("2026年6月"));

    expect(await screen.findByText("分组内流水读取失败。")).toBeInTheDocument();

    const retryButton = screen.getByRole("button", { name: "重试" });
    fireEvent.click(retryButton);

    expect(loadGroupItemsAction).toHaveBeenCalledTimes(2);
  });

  it("加载更多分组失败时显示局部错误和重试按钮", async () => {
    const loadMoreGroupsAction = vi
      .fn()
      .mockRejectedValue(new Error("load error"));

    render(
      <TransactionMonthList
        loadGroupItemsAction={async () => ({ groups: [], nextOffset: null })}
        loadMoreGroupsAction={loadMoreGroupsAction}
        timeGroupView={createView({ nextOffset: 2 })}
      />,
    );

    await act(async () => {
      triggerIntersection();
    });

    expect(await screen.findByText("更多分组读取失败。")).toBeInTheDocument();

    const retryButton = screen.getByRole("button", { name: "重试" });
    fireEvent.click(retryButton);

    expect(loadMoreGroupsAction).toHaveBeenCalledTimes(2);
  });
});
