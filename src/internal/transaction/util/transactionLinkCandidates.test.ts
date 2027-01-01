import { describe, expect, it } from "vitest";
import { createTransactionListItem } from "test/mocks/transactions";
import {
  adjustLinkCandidate,
  getLinkCandidateDefaultAmount,
  isLinkCandidateSettled,
  isLinkCandidatePartiallySettled,
  toTransactionLinkCandidates,
} from "./transactionLinkCandidates";

describe("transactionLinkCandidates", () => {
  it("部分结清只接受正剩余且小于原金额", () => {
    const base = {
      accountCurrency: "JPY",
      amount: "100",
      categoryName: "支出",
      id: "partial",
      parentCategoryName: null,
      refundedAmount: "0",
      remainingRefundableAmount: "100",
      transactionAt: "2026-11-01T00:00:00Z",
      transactionRecordId: "record",
    };
    expect(isLinkCandidatePartiallySettled(base)).toBe(false);
    expect(
      isLinkCandidatePartiallySettled({
        ...base,
        remainingRefundableAmount: "90",
      }),
    ).toBe(true);
    expect(
      isLinkCandidatePartiallySettled({
        ...base,
        remainingRefundableAmount: "0",
        isSettled: true,
      }),
    ).toBe(false);
    expect(
      isLinkCandidatePartiallySettled({
        ...base,
        remainingRefundableAmount: "-10",
        isSettled: true,
      }),
    ).toBe(false);
  });

  const record = createTransactionListItem({
    categoryItems: [
      {
        id: "expense",
        categoryName: "午餐",
        categoryType: "expense",
        parentCategoryName: "餐饮",
        amount: "100",
        remainingRefundableAmount: "-20",
        refundedAmount: "50",
        isSettled: true,
        businessStatus: {
          incomeLinkRole: null,
          settlementStatus: "reimbursementSurplus",
          offsetComposition: { refundAmount: "50", reimbursementAmount: "70" },
        },
      },
      {
        id: "income",
        categoryName: "收入",
        categoryType: "income",
        parentCategoryName: null,
        amount: "100",
        remainingRefundableAmount: "100",
      },
      {
        categoryName: "无明细ID",
        categoryType: "expense",
        parentCategoryName: null,
        amount: "100",
        remainingRefundableAmount: "100",
      },
      {
        id: "discount",
        categoryName: "优惠抵扣",
        categoryType: "expense",
        parentCategoryName: null,
        amount: "-30",
        remainingRefundableAmount: "-30",
      },
    ],
  });
  it("只展开可识别的支出并保留核销金额和商家账户元数据", () => {
    expect(toTransactionLinkCandidates([record])).toEqual([
      expect.objectContaining({
        id: "expense",
        amount: "100",
        remainingRefundableAmount: "-20",
        isSettled: true,
        refundedAmount: "50",
        reimbursementAmount: "70",
        merchantName: record.merchant_name,
        accountName: record.account_name,
      }),
    ]);
  });
  it("候选备注优先使用明细备注，没有明细备注时使用记录备注", () => {
    const detail = {
      ...record,
      note: "记录备注",
      categoryItems: [{ ...record.categoryItems[0], note: "明细备注" }],
    };
    expect(toTransactionLinkCandidates([detail])[0]?.note).toBe("明细备注");
    expect(
      toTransactionLinkCandidates([
        {
          ...detail,
          categoryItems: [{ ...record.categoryItems[0] }],
        },
      ])[0]?.note,
    ).toBe("记录备注");
    const withoutRecordNote = {
      ...record,
      note: "列表回退到了第一明细备注",
      record_note: null,
      categoryItems: [
        { ...record.categoryItems[0], id: "first", note: "第一明细备注" },
        { ...record.categoryItems[0], id: "second", note: null },
      ],
    };
    expect(
      toTransactionLinkCandidates([withoutRecordNote])[1]?.note,
    ).toBeNull();
  });

  it("候选可携带原支出首个付款账户的 ID", () => {
    const candidates = toTransactionLinkCandidates([
      { ...record, account_id: "account-1" },
    ]);
    expect(candidates[0]?.accountId).toBe("account-1");
    expect(toTransactionLinkCandidates([record])[0]?.accountId).toBeUndefined();
    const withMerchant = { ...record, merchant_id: "merchant-1" };
    expect(toTransactionLinkCandidates([withMerchant])[0]?.merchantId).toBe(
      "merchant-1",
    );
  });
  it("已保存候选只使用数据库结清字段，不按剩余金额重复推断", () => {
    const candidate = toTransactionLinkCandidates([record])[0];
    expect(isLinkCandidateSettled(candidate)).toBe(true);
    expect(
      isLinkCandidateSettled({
        ...candidate,
        remainingRefundableAmount: "0",
        isSettled: true,
      }),
    ).toBe(true);
    expect(
      isLinkCandidateSettled({
        ...candidate,
        remainingRefundableAmount: "0.01",
      }),
    ).toBe(true);
    expect(
      isLinkCandidateSettled({
        ...candidate,
        isSettled: false,
        remainingRefundableAmount: "-20",
      }),
    ).toBe(false);
  });
  it.each([
    ["0", ""],
    ["-20", ""],
    ["12.345", "12.345"],
  ])("剩余金额 %s 的默认值为 %s", (remainingRefundableAmount, expected) => {
    const candidate = {
      ...toTransactionLinkCandidates([record])[0],
      isSettled: false,
      remainingRefundableAmount,
    };
    expect(getLinkCandidateDefaultAmount(candidate)).toBe(expected);
  });
  describe("小票中的实时核销", () => {
    const candidate = {
      ...toTransactionLinkCandidates([record])[0],
      amount: "100",
      refundedAmount: "60",
      reimbursementAmount: "10",
      remainingRefundableAmount: "30",
    };
    const refund = { id: candidate.id };
    const reimbursement = { id: candidate.id };

    it("编辑时删除已保存的退款关联会恢复剩余", () => {
      const result = adjustLinkCandidate(
        candidate,
        [],
        [{ amount: "60", refundCandidate: refund }],
      );
      expect(result.remainingRefundableAmount).toBe("90");
      expect(result.refundedAmount).toBe("0");
    });

    it("正在编辑的旧明细不重复扣减，其他草稿明细仍然生效", () => {
      const result = adjustLinkCandidate(
        candidate,
        [
          { id: 1, amount: "80", refundCandidate: refund },
          { id: 2, amount: "15", refundCandidate: refund },
        ],
        [{ amount: "60", refundCandidate: refund }],
        1,
      );
      expect(result.remainingRefundableAmount).toBe("75");
    });

    it("修改已保存金额后以新金额核销", () => {
      const result = adjustLinkCandidate(
        candidate,
        [{ id: 1, amount: "20", refundCandidate: refund }],
        [{ amount: "60", refundCandidate: refund }],
      );
      expect(result.remainingRefundableAmount).toBe("70");
      expect(result.refundedAmount).toBe("20");
    });

    it("改选其他目标后旧原支出恢复剩余", () => {
      const result = adjustLinkCandidate(
        candidate,
        [{ id: 1, amount: "20", refundCandidate: { id: "other" } }],
        [{ amount: "60", refundCandidate: refund }],
      );
      expect(result.remainingRefundableAmount).toBe("90");
      expect(result.refundedAmount).toBe("0");
    });

    it("核销超额的负剩余保持符号，删掉旧关联可恢复为正数", () => {
      const result = adjustLinkCandidate(
        {
          ...candidate,
          refundedAmount: "60",
          reimbursementAmount: "60",
          remainingRefundableAmount: "-20",
          isSettled: true,
        },
        [],
        [{ amount: "30", refundCandidate: refund }],
      );
      expect(result.refundedAmount).toBe("30");
      expect(result.remainingRefundableAmount).toBe("10");
    });

    it("同一张小票两笔退款和一笔报销一起核销，零金额不抵消", () => {
      const result = adjustLinkCandidate(
        candidate,
        [
          { id: 1, amount: "12", refundCandidate: refund },
          { id: 2, amount: "7", refundCandidate: refund },
          { id: 3, amount: "8", reimbursementCandidate: reimbursement },
          { id: 4, amount: "0", refundCandidate: refund },
        ],
        [],
      );
      expect(result.refundedAmount).toBe("79");
      expect(result.reimbursementAmount).toBe("18");
      expect(result.remainingRefundableAmount).toBe("3");
    });
  });
});
