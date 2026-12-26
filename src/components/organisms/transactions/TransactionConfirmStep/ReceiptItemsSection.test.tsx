import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TransactionItemSummary } from "../TransactionForm/TransactionForm.types";
import { ReceiptItemsSection } from "./ReceiptItemsSection";
import type { useTransactionForm } from "../TransactionForm/useTransactionForm";

afterEach(cleanup);

function createItem(
  remainingAfterPreviewAmount: string | null,
  manuallySettled = false,
): TransactionItemSummary {
  return {
    id: 1,
    amount: "135",
    categoryId: "refund",
    category: {
      id: "refund",
      name: "退款",
      type: "income",
      parentId: null,
      parentName: null,
    },
    businessNetAmount: "0",
    businessStatus: {
      incomeLinkRole: "refund",
      offsetComposition: {
        refundAmount: "0",
        reimbursementAmount: "0",
      },
      settlementStatus: null,
    },
    refundCandidate: { id: "expense-item" } as never,
    manuallySettled,
    remainingAfterPreviewAmount,
    linkPreview: {
      rate: 24.1298,
      rateDate: "2026-12-11",
      incomeCurrency: "CNY",
      targetCurrency: "JPY",
      actualTargetAmount: "3258",
      foldedBackAmount: "0",
      businessNetAmount: "0",
    } as never,
  } as TransactionItemSummary;
}

function renderSection(
  remainingAfterPreviewAmount: string | null,
  manuallySettled = false,
) {
  const setManuallySettled = vi.fn();
  const form = {
    selectedAccount: { currency: "CNY" },
    itemSummaries: [createItem(remainingAfterPreviewAmount, manuallySettled)],
    setManuallySettled,
    openItemSheet: vi.fn(),
    removeItem: vi.fn(),
    openSheet: vi.fn(),
  } as unknown as ReturnType<typeof useTransactionForm>;

  render(
    <ReceiptItemsSection
      form={form}
      invalidItems={[]}
      canAddItem={false}
      onAmount={vi.fn()}
    />,
  );
  return { setManuallySettled };
}

describe("ReceiptItemsSection 手动结清开关", () => {
  it("跨币种预览后仍剩余 ¥22 时显示开关", () => {
    renderSection("22");
    expect(
      screen.getByRole("switch", { name: "手动结清" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/抵消原支出 ¥3,258/)).toBeInTheDocument();
  });

  it.each(["0", "-0.001", null])(
    "预览后剩余为 %s 时不显示开关",
    (remaining) => {
      renderSection(remaining);
      expect(
        screen.queryByRole("switch", { name: "手动结清" }),
      ).not.toBeInTheDocument();
    },
  );

  it("编辑已保存的退款时显示当前标记状态并可切换", () => {
    const { setManuallySettled } = renderSection("22", true);
    const toggle = screen.getByRole("switch", { name: "手动结清" });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(setManuallySettled).toHaveBeenCalledWith(1, false);
  });
});

describe("ReceiptItemsSection 原支出明细的手动结清开关", () => {
  function renderExpense(item: Partial<TransactionItemSummary>) {
    const setManuallySettled = vi.fn();
    const form = {
      selectedAccount: { currency: "JPY" },
      itemSummaries: [
        {
          id: 1,
          amount: "100",
          categoryId: "lunch",
          category: {
            id: "lunch",
            name: "午餐",
            type: "expense",
            parentId: null,
            parentName: null,
          },
          persistedId: "expense-item",
          refundedAmount: "30",
          reimbursementAmount: "0",
          manuallySettled: false,
          savedManuallySettled: false,
          ...item,
        } as TransactionItemSummary,
      ],
      setManuallySettled,
      openItemSheet: vi.fn(),
      removeItem: vi.fn(),
      openSheet: vi.fn(),
    } as unknown as ReturnType<typeof useTransactionForm>;
    render(
      <ReceiptItemsSection
        form={form}
        invalidItems={[]}
        canAddItem={false}
        onAmount={vi.fn()}
      />,
    );
    return { setManuallySettled };
  }

  it("部分退款的原支出明细下显示开关，切换只改草稿", () => {
    const { setManuallySettled } = renderExpense({});
    const toggle = screen.getByRole("switch", { name: "手动结清" });
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);
    expect(setManuallySettled).toHaveBeenCalledWith(1, true);
  });

  it.each<[string, Partial<TransactionItemSummary>]>([
    ["没有退款或报销", { refundedAmount: "0" }],
    ["已自然抵完", { refundedAmount: "100" }],
    ["尚未保存", { persistedId: undefined }],
  ])("%s时不显示开关", (_, item) => {
    renderExpense(item);
    expect(
      screen.queryByRole("switch", { name: "手动结清" }),
    ).not.toBeInTheDocument();
  });

  it("已手动结清的原支出显示开关以便取消", () => {
    renderExpense({ manuallySettled: true, savedManuallySettled: true });
    expect(screen.getByRole("switch", { name: "手动结清" })).toBeChecked();
  });
});

describe("ReceiptItemsSection 明细备注", () => {
  function renderItem(note?: string) {
    const item = {
      id: 1,
      amount: "598",
      categoryId: "bento",
      category: {
        id: "bento",
        name: "便当",
        type: "expense",
        parentId: "food",
        parentName: "餐饮",
      },
      ...(note ? { note } : {}),
    } as TransactionItemSummary;
    const form = {
      selectedAccount: { currency: "JPY" },
      itemSummaries: [item],
      openItemSheet: vi.fn(),
      removeItem: vi.fn(),
      openSheet: vi.fn(),
    } as unknown as ReturnType<typeof useTransactionForm>;
    render(
      <ReceiptItemsSection
        form={form}
        invalidItems={[]}
        canAddItem
        onAmount={vi.fn()}
      />,
    );
  }

  it("有备注时显示在分类下面", () => {
    renderItem("牛すき焼き重");
    expect(screen.getByText("便当")).toBeInTheDocument();
    expect(screen.getByText("牛すき焼き重")).toBeInTheDocument();
  });

  it("没有备注时不多出一行", () => {
    renderItem();
    expect(screen.queryByText("牛すき焼き重")).not.toBeInTheDocument();
  });
});

describe("ReceiptItemsSection 系统明细排在最下面（#1459）", () => {
  function item(
    id: number,
    category: TransactionItemSummary["category"],
  ): TransactionItemSummary {
    return {
      id,
      amount: "100",
      categoryId: category?.id ?? "",
      category,
    } as TransactionItemSummary;
  }
  const tax = {
    id: "tax",
    name: "税费",
    type: "expense",
    parentId: null,
    parentName: null,
    systemKey: "consumption_tax",
  } as const;
  const lunch = {
    id: "lunch",
    name: "午餐",
    type: "expense",
    parentId: "food",
    parentName: "餐饮",
  } as const;

  function renderItems(items: TransactionItemSummary[]) {
    const form = {
      selectedAccount: { currency: "JPY" },
      itemSummaries: items,
      openItemSheet: vi.fn(),
      removeItem: vi.fn(),
      openSheet: vi.fn(),
    } as unknown as ReturnType<typeof useTransactionForm>;
    render(
      <ReceiptItemsSection
        form={form}
        invalidItems={[]}
        canAddItem={false}
        onAmount={vi.fn()}
      />,
    );
  }

  it("税费先加也排在普通明细和未选择分类后面，中间有分隔线", () => {
    renderItems([item(1, tax), item(2, lunch), item(3, undefined)]);
    const groups = screen
      .getAllByRole("group")
      .map((group) => group.getAttribute("aria-label"));
    expect(groups).toEqual(["餐饮", "税费"]);
    const separator = screen.getByRole("separator");
    expect(
      screen.getByText("未选择分类").compareDocumentPosition(separator) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      separator.compareDocumentPosition(
        screen.getByRole("group", { name: "税费" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("只有系统明细时不显示分隔线", () => {
    renderItems([item(1, tax)]);
    expect(screen.queryByRole("separator")).toBeNull();
  });
});
