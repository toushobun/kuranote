import { describe, expect, it } from "vitest";
import { isTransactionItemSettledAfterOffsetPreview } from "./transactionSpecialStatus";

import {
  fromTransactionSpecialStatusStorageValue,
  resolveTransactionBusinessStatus,
  toTransactionSpecialStatusStorageValue,
  transactionSpecialStatuses,
} from "./transactionSpecialStatus";

describe("transactionSpecialStatus", () => {
  it("在领域值和数据库值之间集中双向映射", () => {
    expect(
      transactionSpecialStatuses.map((status) => [
        status,
        toTransactionSpecialStatusStorageValue(status),
      ]),
    ).toEqual([
      ["pendingReimbursement", "pending_reimbursement"],
      ["reimbursed", "reimbursed"],
      ["reimbursementSurplus", "reimbursement_surplus"],
    ]);
    expect(fromTransactionSpecialStatusStorageValue(null)).toBeNull();
    expect(
      fromTransactionSpecialStatusStorageValue("pending_reimbursement"),
    ).toBe("pendingReimbursement");
    expect(
      fromTransactionSpecialStatusStorageValue("reimbursement_surplus"),
    ).toBe("reimbursementSurplus");
  });

  it("分别派生结算状态、核销来源构成和收入关联角色", () => {
    expect(
      resolveTransactionBusinessStatus({
        isRefundIncome: true,
        isReimbursementIncome: true,
        refundedAmount: "40",
        reimbursementAmount: "60",
        specialStatus: "reimbursed",
      }),
    ).toEqual({
      incomeLinkRole: "refund",
      offsetComposition: {
        refundAmount: "40",
        reimbursementAmount: "60",
      },
      settlementStatus: "reimbursed",
    });
    expect(
      resolveTransactionBusinessStatus({ isReimbursementIncome: true }),
    ).toEqual({
      incomeLinkRole: "reimbursement",
      offsetComposition: {
        refundAmount: "0",
        reimbursementAmount: "0",
      },
      settlementStatus: null,
    });
    expect(
      resolveTransactionBusinessStatus({
        specialStatus: "pending_reimbursement",
      }),
    ).toEqual({
      incomeLinkRole: null,
      offsetComposition: {
        refundAmount: "0",
        reimbursementAmount: "0",
      },
      settlementStatus: "pendingReimbursement",
    });
    expect(
      resolveTransactionBusinessStatus({
        reimbursementAmount: "120",
        specialStatus: "reimbursement_surplus",
      }),
    ).toEqual({
      incomeLinkRole: null,
      offsetComposition: {
        refundAmount: "0",
        reimbursementAmount: "120",
      },
      settlementStatus: "reimbursementSurplus",
    });
    expect(resolveTransactionBusinessStatus({})).toBeNull();
  });

  it.each([
    [BigInt(70), true, BigInt(30), true],
    [BigInt(70), false, BigInt(30), false],
    [BigInt(0), false, BigInt(100), true],
    [BigInt(-20), false, BigInt(120), true],
    [BigInt(70), true, BigInt(0), false],
  ] as const)(
    "预览结清规则：剩余 %s、手动 %s、抵消 %s",
    (remaining, manuallySettled, offset, expected) => {
      expect(
        isTransactionItemSettledAfterOffsetPreview(
          remaining,
          manuallySettled,
          offset,
        ),
      ).toBe(expected);
    },
  );

  it("数据库结清字段覆盖待报销状态，支持手动结清的部分抵消", () => {
    expect(
      resolveTransactionBusinessStatus({
        isSettled: true,
        refundedAmount: "40",
        specialStatus: "pending_reimbursement",
      }),
    ).toMatchObject({
      offsetComposition: { refundAmount: "40", reimbursementAmount: "0" },
      settlementStatus: "reimbursed",
    });
  });

  it("没有实际抵消的零金额普通支出不显示完成标签", () => {
    expect(
      resolveTransactionBusinessStatus({
        isSettled: true,
        refundedAmount: "0",
        reimbursementAmount: "0",
      }),
    ).toBeNull();
  });

  it("自然抵完也由数据库结清字段统一映射为完成状态", () => {
    expect(
      resolveTransactionBusinessStatus({
        isSettled: true,
        refundedAmount: "100",
      }),
    ).toMatchObject({ settlementStatus: "reimbursed" });
  });

  it("核销结余状态保留退款和报销构成供展示层使用", () => {
    expect(
      resolveTransactionBusinessStatus({
        refundedAmount: "400",
        reimbursementAmount: "1600",
        specialStatus: "reimbursementSurplus",
      }),
    ).toEqual({
      incomeLinkRole: null,
      offsetComposition: {
        refundAmount: "400",
        reimbursementAmount: "1600",
      },
      settlementStatus: "reimbursementSurplus",
    });
  });

  it("普通支出无论退款多少都不进入报销结算状态", () => {
    expect(
      resolveTransactionBusinessStatus({
        refundedAmount: "100",
        reimbursementAmount: "100",
        specialStatus: null,
      }),
    ).toEqual({
      incomeLinkRole: null,
      offsetComposition: {
        refundAmount: "100",
        reimbursementAmount: "0",
      },
      settlementStatus: null,
    });
  });

  it.each([
    ["JPY", "1.234", "1"],
    ["USD", "1.234", "1.23"],
    ["KWD", "1.234", "1.234"],
  ])("按 %s 的小数位数规范化核销金额", (currency, amount, expected) => {
    expect(
      resolveTransactionBusinessStatus({
        currency,
        refundedAmount: amount,
      }),
    ).toMatchObject({
      offsetComposition: { refundAmount: expected },
    });
  });
});
