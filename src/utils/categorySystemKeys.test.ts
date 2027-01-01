import { describe, expect, it } from "vitest";
import { isRootExpenseSystemKey } from "./categorySystemKeys";

describe("isRootExpenseSystemKey", () => {
  it("手续费、税费与优惠抵扣是可直接选的支出大分类", () => {
    expect(isRootExpenseSystemKey("transfer_fee")).toBe(true);
    expect(isRootExpenseSystemKey("consumption_tax")).toBe(true);
    expect(isRootExpenseSystemKey("discount")).toBe(true);
  });

  it("退款、报销、特殊收入与普通分类不是", () => {
    expect(isRootExpenseSystemKey("refund")).toBe(false);
    expect(isRootExpenseSystemKey("reimbursement")).toBe(false);
    expect(isRootExpenseSystemKey("special_income")).toBe(false);
    expect(isRootExpenseSystemKey(null)).toBe(false);
    expect(isRootExpenseSystemKey(undefined)).toBe(false);
  });
});
