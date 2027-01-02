import { describe, expect, it } from "vitest";
import { isExpenseSystemItemKey } from "./categorySystemKeys";

describe("isExpenseSystemItemKey", () => {
  it("手续费、税费与优惠抵扣是可直接选的支出大分类", () => {
    expect(isExpenseSystemItemKey("transfer_fee")).toBe(true);
    expect(isExpenseSystemItemKey("consumption_tax")).toBe(true);
    expect(isExpenseSystemItemKey("discount")).toBe(true);
  });

  it("退款、报销、特殊收入与普通分类不是", () => {
    expect(isExpenseSystemItemKey("refund")).toBe(false);
    expect(isExpenseSystemItemKey("reimbursement")).toBe(false);
    expect(isExpenseSystemItemKey("special_income")).toBe(false);
    expect(isExpenseSystemItemKey(null)).toBe(false);
    expect(isExpenseSystemItemKey(undefined)).toBe(false);
  });
});
