import { describe, expect, it } from "vitest";
import { planReceiptTotalChange } from "./receiptTotalAdjustment";

const item = (
  id: number,
  amount: string,
  systemKey?: "consumption_tax" | "discount",
) => ({ amount, id, category: systemKey ? { systemKey } : {} });
const receipt = [item(1, "280"), item(2, "1590"), item(3, "5018")];
const plan = (
  items: ReturnType<typeof item>[],
  total: string,
  currency = "JPY",
  discountAvailable = true,
) => planReceiptTotalChange(items, total, currency, { discountAvailable });

describe("planReceiptTotalChange", () => {
  it("合计改大时把差额记成新的税费明细", () => {
    expect(plan(receipt, "7439")).toEqual({
      kind: "apply",
      steps: [{ kind: "add", systemKey: "consumption_tax", amount: "551" }],
    });
  });

  it("已有税费明细时只更新它，其他明细不参与", () => {
    expect(
      plan([...receipt, item(4, "551", "consumption_tax")], "7500"),
    ).toEqual({
      kind: "apply",
      steps: [{ kind: "update", itemId: 4, amount: "612" }],
    });
  });

  it("改成与其他明细合计相同时去掉税费和优惠抵扣明细", () => {
    expect(
      plan([...receipt, item(4, "551", "consumption_tax")], "6888"),
    ).toEqual({ kind: "apply", steps: [{ kind: "remove", itemId: 4 }] });
    expect(plan([...receipt, item(5, "888", "discount")], "6888")).toEqual({
      kind: "apply",
      steps: [{ kind: "remove", itemId: 5 }],
    });
    expect(plan(receipt, "6888")).toEqual({ kind: "apply", steps: [] });
  });

  it("金额没变时不改", () => {
    expect(
      plan([...receipt, item(4, "551", "consumption_tax")], "7439"),
    ).toEqual({ kind: "apply", steps: [] });
  });

  it("合计改小时把差额记成优惠抵扣明细（正数）", () => {
    expect(plan(receipt, "6000")).toEqual({
      kind: "apply",
      steps: [{ kind: "add", systemKey: "discount", amount: "888" }],
    });
    expect(plan([...receipt, item(5, "888", "discount")], "5888")).toEqual({
      kind: "apply",
      steps: [{ kind: "update", itemId: 5, amount: "1000" }],
    });
  });

  it("税费与优惠抵扣互换：改小时去掉税费，改大时去掉优惠抵扣", () => {
    expect(
      plan([...receipt, item(4, "551", "consumption_tax")], "6000"),
    ).toEqual({
      kind: "apply",
      steps: [
        { kind: "remove", itemId: 4 },
        { kind: "add", systemKey: "discount", amount: "888" },
      ],
    });
    expect(plan([...receipt, item(5, "888", "discount")], "7439")).toEqual({
      kind: "apply",
      steps: [
        { kind: "add", systemKey: "consumption_tax", amount: "551" },
        { kind: "remove", itemId: 5 },
      ],
    });
  });

  it("账本没有优惠抵扣分类时不能改小", () => {
    expect(plan(receipt, "6000", "JPY", false)).toEqual({
      kind: "tooSmall",
      minimum: 6888,
    });
  });

  it("按币种小数位计算，避免浮点误差", () => {
    expect(plan([item(1, "10.10"), item(2, "0.20")], "11.40", "CNY")).toEqual({
      kind: "apply",
      steps: [{ kind: "add", systemKey: "consumption_tax", amount: "1.10" }],
    });
  });
});
