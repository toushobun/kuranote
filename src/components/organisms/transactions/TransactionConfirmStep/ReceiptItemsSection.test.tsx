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
