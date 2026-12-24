import { describe, expect, it } from "vitest";

import { buildTransactionCopyDraft } from "./transactionCopyDraft";

describe("buildTransactionCopyDraft", () => {
  it("普通记录带商家、明细（含明细备注）、付款与备注，时间留空，不带关联与已报销状态", () => {
    // 编辑页读出的记录还带着关联、乐观锁等字段。
    const editValues = {
      items: [
        {
          amount: "500",
          categoryId: "c-1",
          note: "牛すき焼き重",
          refundCandidate: null,
          refundedAmount: "100",
          specialStatus: "pendingReimbursement" as const,
        },
        {
          amount: "300",
          categoryId: "c-2",
          specialStatus: "reimbursed" as const,
        },
      ],
      merchantId: "m-1",
      note: "午饭",
      payments: [{ accountId: "a-1", amount: null }],
      transactionAt: "2026-12-20T12:00:00+09:00",
      transactionRecordId: "r-1",
      type: "expense" as const,
    };
    expect(buildTransactionCopyDraft(editValues)).toEqual({
      kind: "normal",
      values: {
        items: [
          {
            amount: "500",
            categoryId: "c-1",
            note: "牛すき焼き重",
            specialStatus: "pendingReimbursement",
          },
          { amount: "300", categoryId: "c-2", specialStatus: null },
        ],
        merchantId: "m-1",
        note: "午饭",
        payments: [{ accountId: "a-1", amount: null }],
        transactionAt: "",
        type: "expense",
      },
    });
  });

  it("账户周转带两边账户与金额，时间留空", () => {
    expect(
      buildTransactionCopyDraft({
        accountId: "a-1",
        note: "",
        transactionAt: "2026-12-20T12:00:00+09:00",
        transactionRecordId: "r-2",
        transferAmount: "10000",
        transferFeeAmount: "110",
        transferTargetAccountId: "a-2",
        transferTargetAmount: "10000",
        type: "transfer",
      }),
    ).toEqual({
      kind: "transfer",
      values: {
        accountId: "a-1",
        note: "",
        transactionAt: "",
        transferAmount: "10000",
        transferFeeAmount: "110",
        transferTargetAccountId: "a-2",
        transferTargetAmount: "10000",
        type: "transfer",
      },
    });
  });

  it("余额调整不能复制", () => {
    expect(
      buildTransactionCopyDraft({
        accountArchived: false,
        accountId: "a-1",
        accountName: "现金",
        currency: "JPY",
        note: "",
        signedDelta: "100",
        transactionAt: "2026-12-20T12:00:00+09:00",
        transactionRecordId: "r-3",
        type: "balance_adjustment",
      }),
    ).toBeNull();
  });
});
