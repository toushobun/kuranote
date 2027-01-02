import { describe, expect, it } from "vitest";

import { fillGroupSummaryLabels } from "./groupSummaryLabels";

const row = (group_key: string, group_label: string | null) => ({
  group_key,
  group_label,
});

describe("fillGroupSummaryLabels", () => {
  it("数据库给的名称原样保留", () => {
    expect(
      fillGroupSummaryLabels("merchant", [row("m1", "食堂")])[0]?.group_label,
    ).toBe("食堂");
  });

  it("兜底名称按分组维度补上", () => {
    const labels = (groupBy: Parameters<typeof fillGroupSummaryLabels>[0]) =>
      fillGroupSummaryLabels(groupBy, [row("x", null)])[0]?.group_label;

    expect(labels("merchant")).toBe("未知商家");
    expect(labels("account")).toBe("未知账户");
    expect(labels("parentCategory")).toBe("未知大分类");
    expect(labels("category")).toBe("未知小分类");
    expect(labels("member")).toBe("未知成员");
    expect(labels("holder")).toBe("未知持有人");
  });

  it("无持有人、特殊状态按键取名称", () => {
    expect(
      fillGroupSummaryLabels("holder", [row("none", null)])[0]?.group_label,
    ).toBe("未指定持有人");
    expect(
      fillGroupSummaryLabels("specialStatus", [
        row("pending_reimbursement", null),
        row("reimbursement_surplus", null),
      ]).map((item) => item.group_label),
    ).toEqual(["待报销", "核销结余"]);
  });

  it("系统分类按 system_key 显示", () => {
    expect(
      fillGroupSummaryLabels(
        "category",
        [row("c1", "手续费"), row("c2", "午餐")],
        new Map([["c1", "discount"]]),
      ).map((item) => item.group_label),
    ).toEqual(["优惠抵扣", "午餐"]);
  });
});
