import { describe, expect, it } from "vitest";
import {
  getCategoryDisplayName,
  isExpenseSystemItemKey,
} from "./categorySystemKeys";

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

describe("getCategoryDisplayName", () => {
  it("系统分类按 system_key 显示当前语言的名称", () => {
    expect(getCategoryDisplayName({ name: "退款", system_key: "refund" })).toBe(
      "退款",
    );
    expect(
      getCategoryDisplayName({ name: "旧名字", system_key: "transfer_fee" }),
    ).toBe("手续费");
  });

  it("用户自己的分类原样显示", () => {
    expect(getCategoryDisplayName({ name: "退款", system_key: null })).toBe(
      "退款",
    );
    expect(getCategoryDisplayName({ name: "午餐" })).toBe("午餐");
  });
});
