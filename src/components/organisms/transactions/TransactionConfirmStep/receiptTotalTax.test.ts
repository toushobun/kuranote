import { describe, expect, it } from "vitest";
import { planReceiptTotalChange } from "./receiptTotalTax";

const item = (id: number, amount: string, tax = false) => ({
  amount,
  id,
  category: tax ? { systemKey: "consumption_tax" as const } : {},
});
const receipt = [item(1, "280"), item(2, "1590"), item(3, "5018")];

describe("planReceiptTotalChange", () => {
  it("合计改大时把差额记成新的税费明细", () => {
    expect(planReceiptTotalChange(receipt, "7439", "JPY")).toEqual({
      kind: "add",
      amount: "551",
    });
  });

  it("已有税费明细时只更新它，其他明细不参与", () => {
    expect(
      planReceiptTotalChange([...receipt, item(4, "551", true)], "7500", "JPY"),
    ).toEqual({ kind: "update", itemId: 4, amount: "612" });
  });

  it("改成与其他明细合计相同时去掉税费明细", () => {
    expect(
      planReceiptTotalChange([...receipt, item(4, "551", true)], "6888", "JPY"),
    ).toEqual({ kind: "remove", itemId: 4 });
    expect(planReceiptTotalChange(receipt, "6888", "JPY")).toEqual({
      kind: "unchanged",
    });
  });

  it("税额没变时不改", () => {
    expect(
      planReceiptTotalChange([...receipt, item(4, "551", true)], "7439", "JPY"),
    ).toEqual({ kind: "unchanged" });
  });

  it("比其他明细合计还小时不改", () => {
    expect(
      planReceiptTotalChange([...receipt, item(4, "551", true)], "6000", "JPY"),
    ).toEqual({ kind: "tooSmall", minimum: 6888 });
  });

  it("按币种小数位计算，避免浮点误差", () => {
    expect(
      planReceiptTotalChange(
        [item(1, "10.10"), item(2, "0.20")],
        "11.40",
        "CNY",
      ),
    ).toEqual({ kind: "add", amount: "1.10" });
  });
});
