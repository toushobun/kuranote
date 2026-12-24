import { describe, expect, it } from "vitest";

import { buildTransactionRetryDraft } from "./retryDraft";

describe("buildTransactionRetryDraft", () => {
  it("普通记录带回商家、时间、备注、付款与明细（含明细备注，不带退款 / 报销关联）", () => {
    expect(
      buildTransactionRetryDraft({
        items: [
          {
            amount: 1200,
            categoryId: "category-food",
            note: "牛すき焼き重",
            refundedItemId: "item-1",
            specialStatus: "pendingReimbursement",
          },
        ],
        merchantId: null,
        note: null,
        payments: [{ accountId: "account-cash", amount: null }],
        transactionAt: "2026-12-22T03:00:00.000Z",
        type: "expense",
      }),
    ).toEqual({
      kind: "normal",
      values: {
        items: [
          {
            amount: "1200",
            categoryId: "category-food",
            note: "牛すき焼き重",
            specialStatus: "pendingReimbursement",
          },
        ],
        merchantId: "",
        note: "",
        payments: [{ accountId: "account-cash", amount: null }],
        transactionAt: "2026-12-22T03:00:00.000Z",
        type: "expense",
      },
    });
  });

  it("转账带回两个账户、金额与手续费", () => {
    expect(
      buildTransactionRetryDraft({
        accountId: "account-cash",
        note: "换汇",
        transactionAt: "2026-12-22T03:00:00.000Z",
        transferAmount: 15000,
        transferFeeAmount: null,
        transferTargetAccountId: "account-usd",
        transferTargetAmount: 100,
        type: "transfer",
      }),
    ).toEqual({
      kind: "transfer",
      values: {
        accountId: "account-cash",
        note: "换汇",
        transactionAt: "2026-12-22T03:00:00.000Z",
        transferAmount: "15000",
        transferFeeAmount: "",
        transferTargetAccountId: "account-usd",
        transferTargetAmount: "100",
        type: "transfer",
      },
    });
  });
});
