import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  TransactionFilterOptions,
  TransactionFilters,
  TransactionGroupBy,
  TransactionGroupPage,
  TransactionMonthPage,
  TransactionTimeGroupViewData,
} from "types/transactions";
import {
  defaultTransactionFilters,
  emptyTransactionFilterOptions,
} from "types/transactions";
import { transactionListPageErrorMessages } from "utils/transactionMessages";

import {
  TransactionsTemplate,
  type TransactionSaveResult,
} from "./Transactions";

const { routerPushMock, routerReplaceMock } = vi.hoisted(() => ({
  routerPushMock: vi.fn(),
  routerReplaceMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/transactions",
  useRouter: () => ({
    push: routerPushMock,
    replace: routerReplaceMock,
  }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock(
  "organisms/transactions/TransactionMonthList/TransactionMonthList",
  () => ({
    TransactionMonthList: ({
      timeGroupView,
    }: {
      timeGroupView: TransactionTimeGroupViewData;
    }): ReactNode => (
      <div data-testid="transaction-month-list">
        {timeGroupView.groups.map((group) => group.label).join(" / ")}
      </div>
    ),
  }),
);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.history.replaceState(null, "", "/");
});

const summary = {
  balance: "0",
  currency: "JPY",
  expense: "0",
  income: "0",
};

const timeGroupView: TransactionTimeGroupViewData = {
  groupBy: "month",
  groups: [
    {
      id: "month:2026-06",
      key: "2026-06",
      label: "2026年6月",
      summary,
      transactionCount: 0,
    },
  ],
  initialDateGroupsByGroupId: {},
  initialExpandedGroupId: null,
  initialNextItemOffsetByGroupId: {},
  nextOffset: null,
};

const filterOptions: TransactionFilterOptions = emptyTransactionFilterOptions;

const loadGroupItemsAction = vi.fn(
  async (): Promise<TransactionMonthPage> => ({
    groups: [],
    nextOffset: null,
  }),
);

const loadMoreGroupsAction = vi.fn(
  async (): Promise<TransactionGroupPage> => ({
    groupBy: "month",
    groups: [],
    nextOffset: null,
  }),
);

function buildGroupView(
  groupBy: TransactionGroupBy,
  label = groupBy === "merchant" ? "便利店" : "2026年6月",
): TransactionTimeGroupViewData {
  return {
    groupBy,
    groups: [
      {
        id: `${groupBy}:test`,
        key: "test",
        label,
        summary,
        transactionCount: 1,
      },
    ],
    initialDateGroupsByGroupId: {},
    initialExpandedGroupId: null,
    initialNextItemOffsetByGroupId: {},
    nextOffset: null,
  };
}

function buildEmptyGroupView(
  groupBy: TransactionGroupBy,
): TransactionTimeGroupViewData {
  return {
    groupBy,
    groups: [],
    initialDateGroupsByGroupId: {},
    initialExpandedGroupId: null,
    initialNextItemOffsetByGroupId: {},
    nextOffset: null,
  };
}

function renderPage({
  deleteTransactionsAction,
  errorMessage = null,
  loadGroupViewAction,
  saveResult = null,
}: {
  deleteTransactionsAction?: () => Promise<object>;
  errorMessage?: string | null;
  loadGroupViewAction?: (
    groupBy: TransactionGroupBy,
    filters: TransactionFilters,
  ) => Promise<TransactionTimeGroupViewData>;
  saveResult?: TransactionSaveResult | null;
} = {}) {
  return render(
    <TransactionsTemplate
      deleteTransactionsAction={deleteTransactionsAction}
      errorMessage={errorMessage}
      filterOptions={filterOptions}
      loadGroupItemsAction={loadGroupItemsAction}
      loadGroupViewAction={loadGroupViewAction}
      loadMoreGroupsAction={loadMoreGroupsAction}
      saveResult={saveResult}
      timeGroupView={timeGroupView}
    />,
  );
}

function applyFilterDialog() {
  fireEvent.click(screen.getByRole("button", { name: "查看结果" }));
}

function openFilterDialog() {
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));
}

function selectFilterOption(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

async function clickClearFiltersButton() {
  const clearButton = await screen.findByRole("button", { name: "清除" });
  fireEvent.click(clearButton);
}

function chip(label: string) {
  return screen.getByRole("button", { name: `去掉筛选条件：${label}` });
}

function queryChip(label: string) {
  return screen.queryByRole("button", { name: `去掉筛选条件：${label}` });
}

function createLoadGroupViewAction() {
  return vi.fn(async (groupBy: TransactionGroupBy) => buildGroupView(groupBy));
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });

  return { promise, reject, resolve };
}

describe("TransactionsTemplate", () => {
  it("显示明细标题和入口", () => {
    const { container } = renderPage();

    expect(
      within(container).getByRole("heading", { name: "小票明细" }),
    ).toBeInTheDocument();
    expect(
      within(container).getByRole("button", { name: "搜索" }),
    ).toBeInTheDocument();
    expect(
      within(container).getByRole("button", { name: "筛选" }),
    ).toBeInTheDocument();
  });

  it("没有批量删除时不显示「选择」", () => {
    renderPage();

    expect(
      screen.queryByRole("button", { name: "选择" }),
    ).not.toBeInTheDocument();
  });

  it("点「选择」进入多选：标题换成已选笔数，底部显示删除按钮", () => {
    renderPage({ deleteTransactionsAction: vi.fn() });

    fireEvent.click(screen.getByRole("button", { name: "选择" }));

    expect(
      screen.getByRole("heading", { name: "已选 0 笔" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "筛选" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "删除 0 笔" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "退出选择" }));

    expect(
      screen.getByRole("heading", { name: "小票明细" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "删除 0 笔" }),
    ).not.toBeInTheDocument();
  });

  it("点击搜索入口进入搜索页", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "搜索" }));

    expect(routerPushMock).toHaveBeenCalledWith("/transactions/search");
  });

  it("向时间分组列表传递当前分组", () => {
    const { container } = renderPage();

    expect(
      within(container).getByTestId("transaction-month-list"),
    ).toHaveTextContent("2026年6月");
  });

  it("保存修改成功后显示反馈弹框并清除结果参数", async () => {
    window.history.replaceState(
      null,
      "",
      "/transactions?month=2026-06&result=updated",
    );
    renderPage({ saveResult: "updated" });

    expect(screen.getByRole("status")).toHaveTextContent("保存成功");

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));

    await waitFor(() => {
      expect(screen.queryByRole("status")).toBeNull();
    });
    expect(routerReplaceMock).toHaveBeenCalledWith(
      "/transactions?month=2026-06",
      {
        scroll: false,
      },
    );
  });

  it("新增记账成功后显示记账成功反馈弹框并清除结果参数", async () => {
    window.history.replaceState(
      null,
      "",
      "/transactions?month=2026-06&result=created",
    );
    renderPage({ saveResult: "created" });

    expect(screen.getByRole("status")).toHaveTextContent("记账成功");

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));

    expect(screen.queryByText("保存成功")).toBeNull();

    await waitFor(() => {
      expect(screen.queryByRole("status")).toBeNull();
    });
    expect(routerReplaceMock).toHaveBeenCalledWith(
      "/transactions?month=2026-06",
      {
        scroll: false,
      },
    );
  });

  it("删除记账成功后显示删除成功反馈弹框并清除结果参数", async () => {
    window.history.replaceState(null, "", "/transactions?result=deleted");
    renderPage({ saveResult: "deleted" });

    expect(screen.getByRole("status")).toHaveTextContent("删除成功");

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));

    await waitFor(() => {
      expect(screen.queryByRole("status")).toBeNull();
    });
    expect(routerReplaceMock).toHaveBeenCalledWith("/transactions", {
      scroll: false,
    });
  });

  it("传入错误信息时显示整页错误状态", () => {
    const { container } = renderPage({
      errorMessage: transactionListPageErrorMessages.initialLoadFailed,
    });

    expect(within(container).getByText("明细读取失败")).toBeInTheDocument();
    expect(
      within(container).getByText(
        transactionListPageErrorMessages.initialLoadFailed,
      ),
    ).toBeInTheDocument();
    expect(within(container).getByText("重新读取")).toBeInTheDocument();
    expect(
      within(container).queryByTestId("transaction-month-list"),
    ).toBeNull();
  });

  it("打开筛选抽屉", () => {
    renderPage();

    openFilterDialog();

    expect(screen.getByRole("heading", { name: "筛选" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "日期" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "分组" })).toBeInTheDocument();
  });

  it("切换按商家显示", async () => {
    const loadGroupViewAction = createLoadGroupViewAction();
    renderPage({ loadGroupViewAction });

    openFilterDialog();
    selectFilterOption("商家");
    applyFilterDialog();

    await waitFor(() => {
      expect(loadGroupViewAction).toHaveBeenCalledWith(
        "merchant",
        defaultTransactionFilters,
      );
      expect(chip("按商家显示")).toBeInTheDocument();
      expect(screen.getByTestId("transaction-month-list")).toHaveTextContent(
        "便利店",
      );
    });
    // 分组写进网址，从记录页返回时恢复（#1279）。
    expect(globalThis.location.pathname + globalThis.location.search).toBe(
      "/transactions?group=merchant",
    );
  });

  it("网址里带的筛选作为初始筛选显示", () => {
    render(
      <TransactionsTemplate
        errorMessage={null}
        filterOptions={filterOptions}
        initialFilters={{ recordType: "expense" }}
        timeGroupView={timeGroupView}
      />,
    );

    expect(chip("支出")).toBeInTheDocument();
  });

  it("有筛选时服务器刷新出同一筛选的新数据也换上（后台上传完成后）", () => {
    const filters: TransactionFilters = { recordType: "expense" };
    const { rerender } = render(
      <TransactionsTemplate
        errorMessage={null}
        filterOptions={filterOptions}
        initialFilters={filters}
        timeGroupView={timeGroupView}
      />,
    );

    rerender(
      <TransactionsTemplate
        errorMessage={null}
        filterOptions={filterOptions}
        initialFilters={{ ...filters }}
        timeGroupView={buildGroupView("month", "刷新后的月份")}
      />,
    );
    expect(screen.getByTestId("transaction-month-list")).toHaveTextContent(
      "刷新后的月份",
    );

    rerender(
      <TransactionsTemplate
        errorMessage={null}
        filterOptions={filterOptions}
        initialFilters={{ recordType: "income" }}
        timeGroupView={buildGroupView("month", "别的筛选的数据")}
      />,
    );
    expect(screen.getByTestId("transaction-month-list")).toHaveTextContent(
      "刷新后的月份",
    );
  });

  it("从统计页点进来时显示返回统计，改筛选后网址仍保留返回目标（#1337）", async () => {
    const loadGroupViewAction = createLoadGroupViewAction();
    render(
      <TransactionsTemplate
        errorMessage={null}
        filterOptions={filterOptions}
        initialFilters={{ recordType: "expense" }}
        loadGroupViewAction={loadGroupViewAction}
        returnTo="/statistics?month=2026-12"
        timeGroupView={timeGroupView}
      />,
    );

    expect(screen.getByRole("link", { name: "返回统计" })).toHaveAttribute(
      "href",
      "/statistics?month=2026-12",
    );

    fireEvent.click(chip("支出"));

    await waitFor(() => {
      expect(globalThis.location.search).toBe(
        "?returnTo=%2Fstatistics%3Fmonth%3D2026-12",
      );
    });
  });

  it("浏览器后退显示的是改筛选前的缓存时，按网址里的筛选重新读取（#1431）", async () => {
    window.history.replaceState(
      null,
      "",
      "/transactions?type=income&group=year",
    );
    const loadGroupViewAction = createLoadGroupViewAction();
    renderPage({ loadGroupViewAction });

    await waitFor(() => {
      expect(loadGroupViewAction).toHaveBeenCalledWith("year", {
        recordType: "income",
      });
    });
    await waitFor(() => expect(chip("收入")).toBeInTheDocument());
  });

  it("网址与页面数据一致时不重新读取", () => {
    window.history.replaceState(null, "", "/transactions");
    const loadGroupViewAction = createLoadGroupViewAction();
    renderPage({ loadGroupViewAction });
    expect(loadGroupViewAction).not.toHaveBeenCalled();
  });

  it("普通筛选在明细页显示条件标签", async () => {
    const loadGroupViewAction = createLoadGroupViewAction();
    renderPage({ loadGroupViewAction });

    openFilterDialog();
    selectFilterOption("支出");
    applyFilterDialog();

    await waitFor(() => {
      expect(loadGroupViewAction).toHaveBeenCalledWith("month", {
        recordType: "expense",
      });
      expect(chip("支出")).toBeInTheDocument();
    });
    expect(globalThis.location.search).toBe("?type=expense");
  });

  it("清除筛选读取中不再显示旧条件", async () => {
    const deferredView = createDeferred<TransactionTimeGroupViewData>();
    let requestCount = 0;
    const loadGroupViewAction = vi.fn(async (groupBy: TransactionGroupBy) => {
      requestCount += 1;
      if (requestCount === 1) return buildGroupView(groupBy);

      return deferredView.promise;
    });
    renderPage({ loadGroupViewAction });

    openFilterDialog();
    selectFilterOption("支出");
    applyFilterDialog();

    await waitFor(() => {
      expect(chip("支出")).toBeInTheDocument();
    });

    await clickClearFiltersButton();

    await waitFor(() => {
      expect(loadGroupViewAction).toHaveBeenCalledTimes(2);
      expect(queryChip("支出")).toBeNull();
    });

    deferredView.resolve(buildGroupView("month"));

    await waitFor(() => {
      expect(screen.getByTestId("transaction-month-list")).toBeInTheDocument();
    });
  });

  it("点条件标签只去掉该条件", async () => {
    const loadGroupViewAction = createLoadGroupViewAction();
    renderPage({ loadGroupViewAction });

    openFilterDialog();
    selectFilterOption("商家");
    selectFilterOption("支出");
    applyFilterDialog();
    fireEvent.click(
      await screen.findByRole("button", { name: "去掉筛选条件：支出" }),
    );

    await waitFor(() => {
      expect(loadGroupViewAction).toHaveBeenLastCalledWith(
        "merchant",
        defaultTransactionFilters,
      );
      expect(queryChip("支出")).toBeNull();
      expect(chip("按商家显示")).toBeInTheDocument();
    });
    expect(globalThis.location.search).toBe("?group=merchant");
  });

  it("移除筛选读取失败后恢复当前结果", async () => {
    let requestCount = 0;
    const loadGroupViewAction = vi.fn(async (groupBy: TransactionGroupBy) => {
      requestCount += 1;
      if (requestCount === 1) return buildGroupView(groupBy);

      throw new Error("Failed to clear filters");
    });
    renderPage({ loadGroupViewAction });

    openFilterDialog();
    selectFilterOption("支出");
    applyFilterDialog();

    await waitFor(() => {
      expect(chip("支出")).toBeInTheDocument();
    });

    await clickClearFiltersButton();

    await waitFor(() => {
      expect(loadGroupViewAction).toHaveBeenCalledTimes(2);
      expect(chip("支出")).toBeInTheDocument();
      expect(screen.getByTestId("transaction-month-list")).toBeInTheDocument();
    });
  });

  it("筛选读取失败时在弹框内显示错误", async () => {
    const loadGroupViewAction = vi.fn(async () => {
      throw new Error("Failed to load filtered groups");
    });
    renderPage({ loadGroupViewAction });

    openFilterDialog();
    selectFilterOption("支出");
    applyFilterDialog();

    await waitFor(() => {
      expect(
        screen.getByText("筛选结果读取失败，请稍后重试。"),
      ).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "筛选" })).toBeInTheDocument();
      expect(screen.getByTestId("transaction-month-list")).toBeInTheDocument();
    });
  });

  it("筛选无结果时显示筛选空态", async () => {
    const loadGroupViewAction = vi.fn(async (groupBy: TransactionGroupBy) =>
      buildEmptyGroupView(groupBy),
    );
    renderPage({ loadGroupViewAction });

    openFilterDialog();
    selectFilterOption("支出");
    applyFilterDialog();

    await waitFor(() => {
      expect(loadGroupViewAction).toHaveBeenCalledWith("month", {
        recordType: "expense",
      });
      expect(screen.getByText("没有找到符合条件的流水。")).toBeInTheDocument();
      expect(screen.queryByText("还没有记账记录。")).toBeNull();
    });
  });

  it("分组和筛选都显示为条件标签", async () => {
    const loadGroupViewAction = createLoadGroupViewAction();
    renderPage({ loadGroupViewAction });

    openFilterDialog();
    selectFilterOption("商家");
    selectFilterOption("支出");
    applyFilterDialog();

    await waitFor(() => {
      expect(loadGroupViewAction).toHaveBeenCalledWith("merchant", {
        recordType: "expense",
      });
      expect(chip("支出")).toBeInTheDocument();
      expect(chip("按商家显示")).toBeInTheDocument();
    });
  });
});
