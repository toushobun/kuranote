import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createTransactionDateGroup,
  createTransactionListItem,
} from "@/test/mocks/transactions";
import { swipeRow } from "@/test/swipeRow";
import type { TransactionRowProps } from "molecules/transactions/TransactionRow";
import {
  ListRemovedRowsContext,
  ListRowDeleteContext,
} from "organisms/listSelection/useListRowDelete";

import { toTransactionLinkCandidates } from "internal/transaction";
import { TransactionLinkCandidateCards } from "organisms/transactions/TransactionLinkCandidateCards/TransactionLinkCandidateCards";

import { TransactionGroupList } from "./TransactionGroupList";

const stableDateLabelTestTime = new Date("2026-06-20T03:00:00.000Z");

vi.mock("molecules/transactions/TransactionRow", () => ({
  TransactionRow: ({ item }: TransactionRowProps): ReactNode => (
    <div data-testid={`row-${item.id}`}>{item.merchant_name ?? "无商家"}</div>
  ),
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(stableDateLabelTestTime);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const defaultGroup = createTransactionDateGroup({
  date: "2026-06-05",
  label: "5日（周五）",
});

describe("TransactionGroupList", () => {
  it("刚删掉的记录马上不显示，删空的日期也不显示", () => {
    const groups = [
      createTransactionDateGroup({
        date: "2026-06-05",
        items: [
          createTransactionListItem({ id: "kept", merchant_name: "便利店" }),
          createTransactionListItem({ id: "removed-1", merchant_name: "超市" }),
        ],
        label: "5日（周五）",
      }),
      createTransactionDateGroup({
        date: "2026-06-04",
        items: [createTransactionListItem({ id: "removed-2" })],
        label: "4日（周四）",
      }),
    ];
    const { container } = render(
      <ListRemovedRowsContext.Provider
        value={new Set(["removed-1", "removed-2"])}
      >
        <TransactionGroupList groups={groups} />
      </ListRemovedRowsContext.Provider>,
    );

    expect(within(container).getByTestId("row-kept")).toBeInTheDocument();
    expect(within(container).queryByTestId("row-removed-1")).toBeNull();
    expect(within(container).queryByTestId("row-removed-2")).toBeNull();
    expect(within(container).queryByText("4日（周四）")).toBeNull();
  });

  it("显示分组日期标签", () => {
    const { container } = render(
      <TransactionGroupList groups={[defaultGroup]} />,
    );

    expect(within(container).getByText("5日（周五）")).toBeInTheDocument();
  });

  it("显示分组内的记账记录", () => {
    const { container } = render(
      <TransactionGroupList groups={[defaultGroup]} />,
    );

    expect(
      within(container).getByTestId("row-00000000-0000-4000-8000-000000009001"),
    ).toBeInTheDocument();
  });

  it("记账记录本身直接链接到编辑页且不显示编辑按钮", () => {
    const { container } = render(
      <TransactionGroupList groups={[defaultGroup]} />,
    );

    expect(
      within(container).getByRole("link", { name: "便利店" }),
    ).toHaveAttribute(
      "href",
      "/transactions/00000000-0000-4000-8000-000000009001/edit",
    );
    expect(within(container).queryByRole("link", { name: "编辑" })).toBeNull();
    expect(
      within(container).queryByRole("button", { name: "删除" }),
    ).toBeNull();
  });

  it("左滑「复制」：账户周转带 method，余额调整不能复制（#1387）", () => {
    const group = createTransactionDateGroup({
      date: "2026-06-05",
      items: [
        createTransactionListItem({ id: "transfer-1", type: "transfer" }),
        createTransactionListItem({
          id: "adjust-1",
          merchant_name: "余额调整",
          type: "balance_adjustment",
        }),
      ],
    });
    render(
      <ListRowDeleteContext.Provider value={vi.fn()}>
        <TransactionGroupList groups={[group]} />
      </ListRowDeleteContext.Provider>,
    );
    const [transfer, adjustment] = screen.getAllByRole("link");

    swipeRow(transfer!, 300, 100);
    expect(screen.getByRole("link", { name: "复制" })).toHaveAttribute(
      "href",
      expect.stringContaining("method=transfer&copyFrom=transfer-1"),
    );

    swipeRow(adjustment!, 300, 100);
    expect(screen.queryByRole("link", { name: "复制" })).toBeNull();
    expect(screen.getByRole("button", { name: "删除" })).toBeInTheDocument();
  });

  it("他人创建的记录也链接到记录页（无编辑权限时由记录页显示只读详情）", () => {
    const group = createTransactionDateGroup({
      items: [
        createTransactionListItem({
          id: "own-record",
          merchant_name: "便利店",
        }),
        createTransactionListItem({
          id: "other-member-record",
          merchant_name: "超市",
          recorder_name: "其他成员",
        }),
      ],
    });
    const { container } = render(<TransactionGroupList groups={[group]} />);

    expect(
      within(container).getByRole("link", { name: "超市" }),
    ).toHaveAttribute("href", "/transactions/other-member-record/edit");
    expect(within(container).getAllByRole("link")).toHaveLength(2);
  });

  it("显示多个分组", () => {
    const group2 = createTransactionDateGroup({
      date: "2026-06-01",
      label: "1日（周一）",
    });
    const { container } = render(
      <TransactionGroupList groups={[defaultGroup, group2]} />,
    );

    expect(within(container).getByText("5日（周五）")).toBeInTheDocument();
    expect(within(container).getByText("1日（周一）")).toBeInTheDocument();
  });

  it("同日记录紧邻且跨日仅保留可见分割线", () => {
    const firstItem = createTransactionListItem({
      id: "00000000-0000-4000-8000-000000009001",
    });
    const secondItem = createTransactionListItem({
      id: "00000000-0000-4000-8000-000000009002",
    });
    const nextDayGroup = createTransactionDateGroup({
      date: "2026-06-04",
      items: [
        createTransactionListItem({
          id: "00000000-0000-4000-8000-000000009003",
        }),
      ],
      label: "4日（周四）",
    });
    const { container } = render(
      <TransactionGroupList
        groups={[
          createTransactionDateGroup({
            date: "2026-06-05",
            items: [firstItem, secondItem],
            label: "5日（周五）",
          }),
          nextDayGroup,
        ]}
      />,
    );

    const firstRow = screen.getByTestId(`row-${firstItem.id}`).closest("a");
    const secondRow = screen.getByTestId(`row-${secondItem.id}`).closest("a");
    const dateGroupList = container.firstElementChild;
    const nextDayContainer = dateGroupList?.children[1];
    const dateDivider = nextDayContainer?.children[0];

    expect(firstRow?.nextElementSibling).toBe(secondRow);
    expect(dateGroupList).toHaveStyle({ gap: "0px" });
    expect(dateDivider).toHaveAttribute("aria-hidden", "true");
  });

  it("跨过本地 0 点后自动重新计算相对日期标签", () => {
    vi.setSystemTime(new Date("2026-07-01T14:50:00.000Z"));

    render(
      <TransactionGroupList
        groups={[
          createTransactionDateGroup({
            date: "2026-07-01",
            label: "1日（旧标签）",
          }),
          createTransactionDateGroup({
            date: "2026-07-02",
            label: "2日（旧标签）",
          }),
        ]}
      />,
    );

    expect(screen.getByText("1日（今天）")).toBeInTheDocument();
    expect(screen.getByText("2日（明天）")).toBeInTheDocument();
    expect(screen.queryByText("1日（旧标签）")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(10 * 60 * 1000);
    });

    expect(screen.getByText("1日（昨天）")).toBeInTheDocument();
    expect(screen.getByText("2日（今天）")).toBeInTheDocument();
  });

  it("显示分组支出汇总", () => {
    const { container } = render(
      <TransactionGroupList groups={[defaultGroup]} />,
    );

    expect(within(container).getByText("支出 ¥1,234")).toBeInTheDocument();
  });

  it("同一分组同时有收入和支出时显示收支与合计", () => {
    const mixedGroup = createTransactionDateGroup({
      items: [
        createTransactionListItem({
          amount: "3130",
          id: "00000000-0000-4000-8000-000000009002",
          type: "expense",
        }),
        createTransactionListItem({
          amount: "260000",
          categoryItems: [
            {
              amount: "260000",
              categoryName: "工资",
              parentCategoryName: "固定收入",
            },
          ],
          id: "00000000-0000-4000-8000-000000009003",
          merchant_name: "株式会社共达",
          type: "income",
        }),
      ],
    });
    const { container } = render(
      <TransactionGroupList groups={[mixedGroup]} />,
    );

    expect(
      within(container).getByText(
        "收入 ¥260,000 / 支出 ¥3,130 / 合计 +¥256,870",
      ),
    ).toBeInTheDocument();
  });

  it("三位小数币种的分组汇总保留币种精度", () => {
    const kwdGroup = createTransactionDateGroup({
      summary: {
        balance: "2.222",
        currency: "KWD",
        expense: "1.111",
        income: "3.333",
      },
    });

    render(<TransactionGroupList groups={[kwdGroup]} />);

    expect(
      screen.getByText("收入 KWD3.333 / 支出 KWD1.111 / 合计 +KWD2.222"),
    ).toBeInTheDocument();
  });

  it("报销选择模式允许选择核销结余候选", () => {
    const onSelectReimbursementItem = vi.fn();
    const reimbursementGroup = createTransactionDateGroup({
      items: [
        createTransactionListItem({
          account_currency: "USD",
          amount: "100",
          categoryItems: [
            {
              amount: "100",
              categoryName: "服装",
              categoryType: "expense",
              id: "reimbursement-item-1",
              parentCategoryName: "购物",
              refundedAmount: "40",
              remainingRefundableAmount: "-20",
              isSettled: true,
            },
          ],
        }),
      ],
    });

    render(
      <TransactionLinkCandidateCards
        candidates={toTransactionLinkCandidates(reimbursementGroup.items)}
        onSelect={onSelectReimbursementItem}
        selectionKind="reimbursement"
        selectedId="reimbursement-item-1"
      />,
    );

    expect(screen.getByRole("radio")).toBeChecked();
    const button = screen.getByRole("button", {
      name: "选择报销明细 服装",
    });
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).not.toBeDisabled();

    fireEvent.click(button);
    expect(onSelectReimbursementItem).toHaveBeenCalledWith(
      expect.objectContaining({
        accountCurrency: "USD",
        id: "reimbursement-item-1",
        remainingRefundableAmount: "-20",
        isSettled: true,
      }),
    );
  });
});

describe("TransactionLinkCandidateCards（由明细列表项转换的候选）", () => {
  function createRefundRecord(
    refundedAmount: string,
    remainingRefundableAmount: string,
  ) {
    return createTransactionListItem({
      account_currency: "USD",
      amount: "100",
      categoryItems: [
        {
          amount: "100",
          categoryName: "服装",
          categoryType: "expense",
          id: "refund-item-1",
          parentCategoryName: "购物",
          refundedAmount,
          remainingRefundableAmount,
          isSettled: Number(remainingRefundableAmount) <= 0,
        },
      ],
    });
  }

  it("退款选择模式使用单选并显示部分退款金额", () => {
    const onSelect = vi.fn();

    render(
      <TransactionLinkCandidateCards
        candidates={toTransactionLinkCandidates([
          createRefundRecord("40", "60"),
        ])}
        onSelect={onSelect}
        selectedId="refund-item-1"
      />,
    );

    expect(screen.getByText(/\$100/)).toBeInTheDocument();
    expect(screen.getByText("已退 $40")).toBeInTheDocument();
    expect(screen.getByRole("radio")).toBeChecked();
    expect(screen.queryByRole("checkbox")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "选择退款明细 服装" }));
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        accountCurrency: "USD",
        id: "refund-item-1",
        remainingRefundableAmount: "60",
      }),
    );
  });

  it("三位小数币种的退款候选金额保留币种精度", () => {
    render(
      <TransactionLinkCandidateCards
        candidates={toTransactionLinkCandidates([
          createTransactionListItem({
            account_currency: "KWD",
            categoryItems: [
              {
                amount: "1.234",
                categoryName: "服装",
                categoryType: "expense",
                id: "refund-item-1",
                parentCategoryName: "购物",
                refundedAmount: "0.111",
                remainingRefundableAmount: "1.123",
              },
            ],
          }),
        ])}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByText(/KWD1\.234/)).toBeInTheDocument();
    expect(screen.getByText("已退 KWD0.111")).toBeInTheDocument();
  });

  it("刚好核销完时仍可继续选择已有候选", () => {
    const onSelect = vi.fn();

    render(
      <TransactionLinkCandidateCards
        candidates={toTransactionLinkCandidates([
          createRefundRecord("100", "0"),
        ])}
        onSelect={onSelect}
      />,
    );

    const button = screen.getByRole("button", {
      name: "选择退款明细 服装",
    });
    expect(button).not.toBeDisabled();
    expect(screen.getByText("已结清")).toBeInTheDocument();

    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "refund-item-1",
        remainingRefundableAmount: "0",
      }),
    );
  });

  it.each([
    { label: "退款", name: "选择退款明细 服装", selectionKind: "refund" },
    {
      label: "报销",
      name: "选择报销明细 服装",
      selectionKind: "reimbursement",
    },
  ] as const)("$label候选不因不同币种而禁用", ({ name, selectionKind }) => {
    const onSelect = vi.fn();
    render(
      <TransactionLinkCandidateCards
        candidates={toTransactionLinkCandidates([
          createRefundRecord("0", "100"),
        ])}
        onSelect={onSelect}
        selectionKind={selectionKind}
      />,
    );
    const button = screen.getByRole("button", { name });
    expect(button).not.toBeDisabled();
    expect(screen.getByRole("radio")).not.toBeDisabled();
    expect(screen.queryByText(/与收款账户币种.*不一致/)).toBeNull();
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "refund-item-1", accountCurrency: "USD" }),
    );
  });

  it("候选与收款账户币种一致时可以选择", () => {
    const onSelect = vi.fn();

    render(
      <TransactionLinkCandidateCards
        candidates={toTransactionLinkCandidates([
          createRefundRecord("0", "100"),
        ])}
        onSelect={onSelect}
      />,
    );

    expect(screen.queryByText(/不可选择/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "选择退款明细 服装" }));
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "refund-item-1" }),
    );
  });
});
