import type { ComponentProps } from "react";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { swipeRow } from "@/test/swipeRow";

import type {
  TransactionGroupPage,
  TransactionListItem,
  TransactionMonthPage,
  TransactionSearchMerchantHit,
  TransactionSearchView,
} from "types/transactions";

import {
  createStoryQueueEntry,
  StoryTransactionSaveQueue,
} from "organisms/transactions/TransactionSaveQueue/transactionSaveQueue.storyUtils";
import { createMerchantSpendingTotal } from "test/mocks/merchantSpending";

import { TransactionSearchTemplate } from "./TransactionSearch";
import { transactionSearchDebounceMs } from "./useTransactionSearch";

type NextImageMockProps = ComponentProps<"img"> & {
  fill?: boolean;
};

const { routerReplaceMock } = vi.hoisted(() => ({
  routerReplaceMock: vi.fn(),
}));

vi.mock("next/image", () => ({
  default: ({ alt, fill, ...props }: NextImageMockProps) => (
    <img alt={alt} data-fill={fill ? "true" : undefined} {...props} />
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/transactions/search",
  useRouter: () => ({
    replace: routerReplaceMock,
  }),
  useSearchParams: () => new URLSearchParams({ q: "便利店" }),
}));

vi.mock("theme/UserThemeProvider", () => ({
  useUserTheme: () => ({
    themeKey: "amberWarmth",
  }),
}));

vi.mock("molecules/transactions/TransactionRow", () => ({
  TransactionRow: ({ item }: { item: TransactionListItem }) => (
    <div data-testid="transaction-row">
      {item.merchant_name ?? item.note ?? item.account_name}
    </div>
  ),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const firstItem = createItem({
  id: "00000000-0000-4000-8000-000000009001",
  merchantName: "便利店",
});
const secondItem = createItem({
  id: "00000000-0000-4000-8000-000000009002",
  merchantName: "咖啡店",
  transactionAt: "2026-06-10T10:00:00.000Z",
});

function createSearchView({
  nextOffset = null,
  totalCount = 2,
}: {
  nextOffset?: number | null;
  totalCount?: number;
} = {}): TransactionSearchView {
  return {
    groupView: {
      groupBy: "month",
      groups: [
        createMonthGroup("2026-07", "2026年7月", "980"),
        createMonthGroup("2026-06", "2026年6月", "1500"),
      ],
      initialDateGroupsByGroupId: {
        "month:2026-07": [
          {
            date: "2026-07-01",
            items: [firstItem],
            label: "07/01",
            summary: {
              balance: "-980",
              currency: "JPY",
              expense: "980",
              income: "0",
            },
          },
        ],
      },
      initialExpandedGroupId: "month:2026-07",
      initialNextItemOffsetByGroupId: { "month:2026-07": null },
      nextOffset,
    },
    totalCount,
  };
}

const emptySearchView: TransactionSearchView = {
  groupView: {
    groupBy: "month",
    groups: [],
    initialDateGroupsByGroupId: {},
    initialExpandedGroupId: null,
    initialNextItemOffsetByGroupId: {},
    nextOffset: null,
  },
  totalCount: 0,
};

function renderSearch({
  deleteTransactionsAction,
  errorMessage = null,
  initialQuery = "便利店",
  isLoading = false,
  loadGroupItemsAction,
  loadGroupPageAction,
  merchantHits,
  searchView = createSearchView(),
}: {
  deleteTransactionsAction?: ComponentProps<
    typeof TransactionSearchTemplate
  >["deleteTransactionsAction"];
  errorMessage?: string | null;
  initialQuery?: string;
  isLoading?: boolean;
  loadGroupItemsAction?: (
    query: string,
    monthKey: string,
    offset: number,
  ) => Promise<TransactionMonthPage>;
  loadGroupPageAction?: (
    query: string,
    offset: number,
  ) => Promise<TransactionGroupPage>;
  merchantHits?: TransactionSearchMerchantHit[];
  searchView?: TransactionSearchView;
} = {}) {
  return render(
    <TransactionSearchTemplate
      deleteTransactionsAction={deleteTransactionsAction}
      errorMessage={errorMessage}
      initialQuery={initialQuery}
      isLoading={isLoading}
      loadGroupItemsAction={loadGroupItemsAction}
      loadGroupPageAction={loadGroupPageAction}
      merchantHits={merchantHits}
      searchView={searchView}
    />,
  );
}

describe("TransactionSearchTemplate", () => {
  it("显示搜索框和搜索结果条数", () => {
    renderSearch();

    const input = screen.getByLabelText("搜索关键词");
    expect(input).toHaveValue("便利店");
    expect(input.parentElement).toHaveStyle({ fontSize: "16px" });
    expect(screen.getByText("共 2 条结果")).toBeInTheDocument();
    expect(screen.getByText("便利店")).toBeInTheDocument();
  });

  it("命中商家时在结果数下方显示商家合计卡，点进商家详情", () => {
    renderSearch({
      merchantHits: [
        {
          iconUrl: null,
          id: "m-1",
          name: "7-Eleven",
          total: createMerchantSpendingTotal({ merchantId: "m-1" }),
        },
      ],
    });

    expect(
      screen.getByRole("link", { name: "7-Eleven的消费详情" }),
    ).toHaveAttribute(
      "href",
      `/merchants/m-1?returnTo=${encodeURIComponent(
        "/transactions/search?q=%E4%BE%BF%E5%88%A9%E5%BA%97",
      )}`,
    );
    expect(screen.getByText("312 笔")).toBeInTheDocument();
  });

  it("结果行和明细列表一样可以左滑复制、删除（#1387）", () => {
    renderSearch({ deleteTransactionsAction: vi.fn() });

    swipeRow(screen.getByRole("link", { name: /便利店/ }), 300, 100);

    expect(screen.getByRole("link", { name: "复制" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "删除" })).toBeInTheDocument();
  });

  it("改过还没上传完的结果行先显示改后的内容，新增的记录不加进结果", async () => {
    render(
      <StoryTransactionSaveQueue
        entries={[
          createStoryQueueEntry({ id: "request-new" }),
          createStoryQueueEntry({
            id: "request-edit",
            operation: "saveEdit",
            previewItem: { ...firstItem, merchant_name: "超市" },
            targetRecordId: firstItem.id,
          }),
        ]}
      >
        <TransactionSearchTemplate
          errorMessage={null}
          initialQuery="便利店"
          searchView={createSearchView()}
        />
      </StoryTransactionSaveQueue>,
    );

    expect(await screen.findByText("超市")).toBeInTheDocument();
    expect(screen.getAllByTestId("transaction-row")).toHaveLength(1);
  });

  it("结果与明细列表一样按月份分组，第一个月默认展开", () => {
    renderSearch();

    expect(screen.getByText("2026年7月")).toBeInTheDocument();
    expect(screen.getByText("2026年6月")).toBeInTheDocument();
    expect(screen.queryByText("咖啡店")).not.toBeInTheDocument();
  });

  it("展开其他月份时带上搜索词读取该月流水", async () => {
    const loadGroupItemsAction = vi.fn(async () => ({
      groups: [
        {
          date: "2026-06-10",
          items: [secondItem],
          label: "06/10",
          summary: {
            balance: "-980",
            currency: "JPY",
            expense: "980",
            income: "0",
          },
        },
      ],
      nextOffset: null,
    }));
    renderSearch({ loadGroupItemsAction });

    fireEvent.click(screen.getByText("2026年6月"));

    await waitFor(() => {
      expect(loadGroupItemsAction).toHaveBeenCalledWith("便利店", "2026-06", 0);
      expect(screen.getByText("咖啡店")).toBeInTheDocument();
    });
  });

  it("取消搜索返回明细页", () => {
    renderSearch();

    expect(screen.getByRole("link", { name: "取消" })).toHaveAttribute(
      "href",
      "/transactions",
    );
  });

  it("返回箭头返回明细页", () => {
    renderSearch();

    expect(screen.getByRole("link", { name: "返回明细页" })).toHaveAttribute(
      "href",
      "/transactions",
    );
  });

  it("提交关键词后更新搜索路由", () => {
    renderSearch();
    const input = screen.getByLabelText("搜索关键词");

    fireEvent.change(input, {
      target: { value: "咖啡 午餐" },
    });
    fireEvent.submit(input.closest("form") as HTMLFormElement);

    expect(routerReplaceMock).toHaveBeenCalledWith(
      "/transactions/search?q=%E5%92%96%E5%95%A1+%E5%8D%88%E9%A4%90",
    );
  });

  it("停止输入一段时间后自动搜索，连续输入只搜索最后的关键词", () => {
    vi.useFakeTimers();
    try {
      renderSearch();
      const input = screen.getByLabelText("搜索关键词");

      fireEvent.change(input, { target: { value: "79" } });
      act(() => vi.advanceTimersByTime(transactionSearchDebounceMs - 1));
      fireEvent.change(input, { target: { value: "7930" } });
      act(() => vi.advanceTimersByTime(transactionSearchDebounceMs - 1));
      expect(routerReplaceMock).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(1));
      expect(routerReplaceMock).toHaveBeenCalledTimes(1);
      expect(routerReplaceMock).toHaveBeenCalledWith(
        "/transactions/search?q=7930",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("输入法选字过程中不搜索，选字确定后再搜索", () => {
    vi.useFakeTimers();
    try {
      renderSearch();
      const input = screen.getByLabelText("搜索关键词");

      fireEvent.compositionStart(input);
      fireEvent.change(input, { target: { value: "ka" } });
      act(() => vi.advanceTimersByTime(transactionSearchDebounceMs * 2));
      expect(routerReplaceMock).not.toHaveBeenCalled();
      expect(input).toHaveValue("ka");

      fireEvent.change(input, { target: { value: "咖" } });
      fireEvent.compositionEnd(input);
      act(() => vi.advanceTimersByTime(transactionSearchDebounceMs));
      expect(routerReplaceMock).toHaveBeenCalledTimes(1);
      expect(routerReplaceMock).toHaveBeenCalledWith(
        "/transactions/search?q=%E5%92%96",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("关键词与当前结果相同时不重复搜索", () => {
    vi.useFakeTimers();
    try {
      renderSearch();
      const input = screen.getByLabelText("搜索关键词");

      fireEvent.change(input, { target: { value: " 便利店 " } });
      act(() => vi.advanceTimersByTime(transactionSearchDebounceMs));
      fireEvent.submit(input.closest("form") as HTMLFormElement);

      expect(routerReplaceMock).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("搜索结果更新后不覆盖仍在输入的关键词", () => {
    const view = renderSearch();
    const input = screen.getByLabelText("搜索关键词");

    fireEvent.change(input, { target: { value: "咖啡店" } });
    view.rerender(
      <TransactionSearchTemplate
        errorMessage={null}
        initialQuery="咖啡"
        searchView={createSearchView()}
      />,
    );

    expect(input).toHaveValue("咖啡店");
  });

  it("清除按钮清空搜索词", () => {
    renderSearch();

    fireEvent.click(screen.getByRole("button", { name: "清除搜索词" }));

    expect(screen.getByLabelText("搜索关键词")).toHaveValue("");
    expect(routerReplaceMock).toHaveBeenCalledWith("/transactions/search");
  });

  it("没有关键词时显示搜索引导空态和插图", () => {
    renderSearch({ initialQuery: "", searchView: emptySearchView });

    expect(screen.getByText("可搜商家、备注、金额、成员")).toBeInTheDocument();
    expect(screen.getByTestId("search-illustration-guide")).toBeInTheDocument();
    expect(screen.getByAltText("搜索引导插图")).toHaveAttribute(
      "src",
      "/assets/kura-search/search_illustration_amber_warmth.png",
    );
  });

  it("无结果时显示搜索无结果空态和插图", () => {
    renderSearch({ searchView: emptySearchView });

    expect(screen.getByText("无搜索结果")).toBeInTheDocument();
    expect(screen.getByTestId("search-illustration-empty")).toBeInTheDocument();
    expect(screen.getByAltText("搜索无结果插图")).toHaveAttribute(
      "src",
      "/assets/kura-search/empty_amber_warmth.png",
    );
  });

  it("结果行链接到记录页，并带上返回搜索结果的网址", () => {
    renderSearch();

    expect(screen.getByText("便利店").closest("a")).toHaveAttribute(
      "href",
      "/transactions/00000000-0000-4000-8000-000000009001/edit?returnTo=%2Ftransactions%2Fsearch%3Fq%3D%25E4%25BE%25BF%25E5%2588%25A9%25E5%25BA%2597",
    );
  });

  it("读取失败时显示错误状态", () => {
    renderSearch({ errorMessage: "搜索结果读取失败，请稍后重新读取。" });

    expect(screen.getByText("搜索读取失败")).toBeInTheDocument();
    expect(
      screen.getByText("搜索结果读取失败，请稍后重新读取。"),
    ).toBeInTheDocument();
  });

  it("显示加载中状态", () => {
    renderSearch({ isLoading: true, searchView: emptySearchView });

    expect(screen.getByText("搜索中...")).toBeInTheDocument();
  });
});

function createMonthGroup(key: string, label: string, expense: string) {
  return {
    id: `month:${key}`,
    key,
    label,
    summary: {
      balance: `-${expense}`,
      currency: "JPY",
      expense,
      income: "0",
    },
    transactionCount: 1,
  };
}

function createItem({
  id,
  merchantName,
  transactionAt = "2026-07-01T10:00:00.000Z",
}: {
  id: string;
  merchantName: string;
  transactionAt?: string;
}): TransactionListItem {
  return {
    account_currency: "JPY",
    account_name: "三井住友银行",
    amount: "980",
    converted_amount: "980",
    categoryItems: [
      {
        amount: "980",
        categoryName: "午餐",
        categoryType: "expense",
        parentCategoryName: "饮食",
      },
    ],
    created_at: transactionAt,
    id,
    merchant_icon_url: null,
    merchant_name: merchantName,
    note: null,
    recorder_name: "我",
    transaction_at: transactionAt,
    type: "expense",
  };
}
