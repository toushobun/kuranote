import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { TransactionFormInitialValues } from "../TransactionForm/TransactionForm.types";
import { TransactionOffsetActions } from "./TransactionOffsetActions";
const manualSettlementAction = async () => ({});

const initialValues: TransactionFormInitialValues = {
  type: "expense",
  transactionRecordId: "record",
  merchantId: "merchant",
  note: "",
  transactionAt: "",
  items: [],
  payments: [],
};
afterEach(cleanup);
describe("TransactionOffsetActions", () => {
  it.each(["income", "transfer", "balance_adjustment"] as const)(
    "%s 不显示入口",
    (type) => {
      render(
        <TransactionOffsetActions
          transactionItemSpecialStatusEnabled
          initialValues={{ ...initialValues, type }}
          canWriteTransactions
        />,
      );
      expect(screen.queryByRole("link")).toBeNull();
    },
  );
  it("无记账权限不显示入口", () => {
    render(
      <TransactionOffsetActions
        transactionItemSpecialStatusEnabled
        initialValues={initialValues}
        canWriteTransactions={false}
      />,
    );
    expect(screen.queryByRole("link")).toBeNull();
  });
  it.each([false, true])(
    "特殊状态开关关闭时不显示退款和报销入口（待报销：%s）",
    (pending) => {
      render(
        <TransactionOffsetActions
          initialValues={{
            ...initialValues,
            items: [
              {
                amount: "30",
                categoryId: "expense",
                specialStatus: pending ? "pendingReimbursement" : null,
              },
            ],
          }}
          canWriteTransactions
          transactionItemSpecialStatusEnabled={false}
        />,
      );
      expect(screen.queryByRole("link", { name: "记录退款" })).toBeNull();
      expect(screen.queryByRole("link", { name: "记录报销到账" })).toBeNull();
    },
  );
  it.each([false, true])(
    "支出显示退款，待报销状态为 %s 时按条件显示报销入口",
    (pending) => {
      render(
        <TransactionOffsetActions
          transactionItemSpecialStatusEnabled
          initialValues={{
            ...initialValues,
            items: [
              {
                amount: "30",
                categoryId: "expense",
                specialStatus: pending ? "pendingReimbursement" : null,
              },
            ],
          }}
          canWriteTransactions
        />,
      );
      expect(screen.getByRole("link", { name: "记录退款" })).toHaveAttribute(
        "href",
        "/transactions/new?refundFrom=record",
      );
      expect(
        Boolean(screen.queryByRole("link", { name: "记录报销到账" })),
      ).toBe(pending);
    },
  );
  it("部分抵消且仍有剩余时显示手动结清入口", () => {
    render(
      <TransactionOffsetActions
        initialValues={{
          ...initialValues,
          items: [
            {
              id: "expense-item",
              amount: "100",
              categoryId: "expense",
              refundedAmount: "30",
              reimbursementAmount: "0",
              remainingOffsetAmount: "70",
              manuallySettled: false,
            },
          ],
        }}
        canWriteTransactions
        transactionItemSpecialStatusEnabled
        currency="JPY"
        manualSettlementAction={manualSettlementAction}
      />,
    );

    expect(screen.getByText("还剩 ¥70 没退完")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "手动结清" }),
    ).toBeInTheDocument();
  });

  it("手动结清生效时显示状态和取消入口", () => {
    render(
      <TransactionOffsetActions
        initialValues={{
          ...initialValues,
          items: [
            {
              id: "expense-item",
              amount: "100",
              categoryId: "expense",
              refundedAmount: "30",
              reimbursementAmount: "0",
              remainingOffsetAmount: "70",
              manuallySettled: true,
            },
          ],
        }}
        canWriteTransactions
        transactionItemSpecialStatusEnabled
        currency="JPY"
        manualSettlementAction={manualSettlementAction}
      />,
    );

    expect(screen.getByText("已手动结清")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "取消结清" }),
    ).toBeInTheDocument();
  });

  it("自然抵完或没有抵消时不显示手动结清行", () => {
    render(
      <TransactionOffsetActions
        initialValues={{
          ...initialValues,
          items: [
            {
              id: "naturally-settled",
              amount: "100",
              categoryId: "expense",
              refundedAmount: "100",
              remainingOffsetAmount: "0",
              manuallySettled: false,
            },
            {
              id: "no-offset",
              amount: "100",
              categoryId: "expense",
              refundedAmount: "0",
              remainingOffsetAmount: "100",
              manuallySettled: true,
            },
          ],
        }}
        canWriteTransactions
        transactionItemSpecialStatusEnabled
        currency="JPY"
        manualSettlementAction={manualSettlementAction}
      />,
    );

    expect(screen.queryByText("已手动结清")).not.toBeInTheDocument();
    expect(screen.queryByText(/还剩/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "手动结清" }),
    ).not.toBeInTheDocument();
  });

  it("只读时保留结清状态文字但不显示操作按钮", () => {
    render(
      <TransactionOffsetActions
        initialValues={{
          ...initialValues,
          items: [
            {
              id: "expense-item",
              amount: "100",
              categoryId: "expense",
              refundedAmount: "30",
              remainingOffsetAmount: "70",
              manuallySettled: true,
            },
          ],
        }}
        canWriteTransactions={false}
        transactionItemSpecialStatusEnabled
        currency="JPY"
        manualSettlementAction={manualSettlementAction}
      />,
    );

    expect(screen.getByText("已手动结清")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "取消结清" }),
    ).not.toBeInTheDocument();
  });
});
