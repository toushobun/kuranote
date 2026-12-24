import { describe, expect, it } from "vitest";

import { toRecurringRpcPayload } from "./recurringRpcPayload";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

describe("toRecurringRpcPayload", () => {
  it("普通记录转换为记一笔的 RPC 参数", () => {
    expect(
      toRecurringRpcPayload({
        items: [
          { amount: 85000, categoryId: id(1), specialStatus: null },
          {
            amount: 1000,
            categoryId: id(2),
            specialStatus: "pendingReimbursement",
          },
        ],
        merchantId: id(3),
        note: "房租",
        payments: [{ accountId: id(4), amount: null }],
        type: "expense",
      }),
    ).toEqual({
      items: [
        {
          amount: 85000,
          categoryId: id(1),
          id: null,
          note: null,
          specialStatus: null,
        },
        {
          amount: 1000,
          categoryId: id(2),
          id: null,
          note: null,
          specialStatus: "pending_reimbursement",
        },
      ],
      merchantId: id(3),
      note: "房租",
      payments: [{ accountId: id(4) }],
      type: "expense",
    });
  });

  it("账户周转转换为转账参数", () => {
    expect(
      toRecurringRpcPayload({
        accountId: id(1),
        note: null,
        transferAmount: 52300,
        transferFeeAmount: null,
        transferTargetAccountId: id(2),
        transferTargetAmount: null,
        type: "transfer",
      }),
    ).toEqual({
      amount: 52300,
      feeAmount: null,
      fromAccountId: id(1),
      note: null,
      toAccountId: id(2),
      toAmount: null,
      type: "transfer",
    });
  });
});
