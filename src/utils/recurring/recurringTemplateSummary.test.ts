import { describe, expect, it } from "vitest";

import { summarizeRecurringTemplate } from "./recurringTemplateSummary";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const lookups = {
  accounts: [
    { currency: "JPY", id: id(1), name: "三井住友银行" },
    {
      currency: "JPY",
      icon_url: "https://example.test/card.png",
      id: id(2),
      name: "三井住友卡",
    },
  ],
  categories: [
    {
      id: id(3),
      name: "房租",
      parentId: null,
      parentName: null,
      type: "expense" as const,
    },
  ],
  merchants: [{ icon_url: null, id: id(4), name: "東急住宅リース" }],
};

describe("summarizeRecurringTemplate", () => {
  it("账户周转显示两个账户，头像用转入账户", () => {
    expect(
      summarizeRecurringTemplate(
        {
          accountId: id(1),
          note: null,
          transferAmount: 30000,
          transferFeeAmount: null,
          transferTargetAccountId: id(2),
          transferTargetAmount: null,
          type: "transfer",
        },
        lookups,
      ),
    ).toEqual({
      amount: 30000,
      avatar: {
        iconUrl: "https://example.test/card.png",
        kind: "account",
        name: "三井住友卡",
        toneKey: id(2),
      },
      currency: "JPY",
      detail: "",
      title: "三井住友银行 → 三井住友卡",
    });
  });

  it("普通记录显示商家与合计金额；没有商家时用分类名", () => {
    const template = {
      items: [{ amount: 85000, categoryId: id(3), specialStatus: null }],
      merchantId: id(4),
      note: null,
      payments: [{ accountId: id(1), amount: null }],
      type: "expense" as const,
    };
    expect(summarizeRecurringTemplate(template, lookups)).toMatchObject({
      amount: 85000,
      currency: "JPY",
      detail: "房租",
      title: "東急住宅リース",
    });
    expect(
      summarizeRecurringTemplate({ ...template, merchantId: null }, lookups)
        .title,
    ).toBe("房租");
  });
});
