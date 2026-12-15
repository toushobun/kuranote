import { describe, expect, it } from "vitest";
import { getLinkedIncomeDisplayAmounts } from "./transactionLinkedIncomeDisplay";

const target = {
  id: "expense-1",
} as const;

describe("getLinkedIncomeDisplayAmounts", () => {
  it("按当前明细净额区分抵消 980 和倒赚 1000", () => {
    expect(
      getLinkedIncomeDisplayAmounts({
        amount: "1980",
        businessNetAmount: "1000",
        refundCandidate: target,
      }),
    ).toEqual({ kind: "refund", offsetAmount: 980, surplusAmount: 1000 });
  });

  it("原支出已抵完时整笔退款计入收入", () => {
    expect(
      getLinkedIncomeDisplayAmounts({
        amount: "1000",
        businessNetAmount: "1000",
        reimbursementCandidate: target,
      }),
    ).toEqual({ kind: "reimbursement", offsetAmount: 0, surplusAmount: 1000 });
  });

  it("跨币种小数倒赚时精确计算抵消金额", () => {
    expect(
      getLinkedIncomeDisplayAmounts({
        amount: "3280",
        businessNetAmount: "3144.07",
        refundCandidate: target,
      }),
    ).toEqual({ kind: "refund", offsetAmount: 135.93, surplusAmount: 3144.07 });
  });

  it("原支出尚未抵完时负数净额按零倒赚计算", () => {
    expect(
      getLinkedIncomeDisplayAmounts({
        amount: "100",
        businessNetAmount: "-20",
        refundCandidate: target,
      }),
    ).toEqual({ kind: "refund", offsetAmount: 100, surplusAmount: 0 });
  });

  it("完全抵消和零金额链接不产生倒赚", () => {
    expect(
      getLinkedIncomeDisplayAmounts({
        amount: "980",
        businessNetAmount: "0",
        refundCandidate: target,
      }),
    ).toEqual({ kind: "refund", offsetAmount: 980, surplusAmount: 0 });
    expect(
      getLinkedIncomeDisplayAmounts({
        amount: "0",
        businessNetAmount: "0",
        refundCandidate: target,
      }),
    ).toEqual({ kind: "refund", offsetAmount: 0, surplusAmount: 0 });
  });

  it.each(["refund", "reimbursement"] as const)(
    "汇率读取中不显示%s明细旧的抵消额或倒赚",
    (kind) => {
      expect(
        getLinkedIncomeDisplayAmounts({
          amount: "1000",
          linkRateLoading: true,
          businessStatus: {
            incomeLinkRole: kind,
            offsetComposition: { refundAmount: "0", reimbursementAmount: "0" },
            settlementStatus: null,
            surplusAmount: "500",
          },
        }),
      ).toEqual({ kind, offsetAmount: 0, surplusAmount: 0 });
    },
  );

  it("已保存明细可从业务状态读取倒赚，非关联收入不误认", () => {
    expect(
      getLinkedIncomeDisplayAmounts({
        amount: "1000",
        businessStatus: {
          incomeLinkRole: "refund",
          offsetComposition: { refundAmount: "0", reimbursementAmount: "0" },
          settlementStatus: null,
          surplusAmount: "1000",
        },
      }),
    ).toEqual({ kind: "refund", offsetAmount: 0, surplusAmount: 1000 });
    expect(
      getLinkedIncomeDisplayAmounts({
        amount: "500",
        businessNetAmount: "500",
      }),
    ).toEqual({ kind: null, offsetAmount: 0, surplusAmount: 0 });
  });
});
