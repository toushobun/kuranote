import { describe, expect, it } from "vitest";

import { recurringTemplateReferences } from "./recurringEntry";

describe("recurringTemplateReferences", () => {
  it("待输入的分类不算在用到的分类里", () => {
    expect(
      recurringTemplateReferences({
        items: [
          { amount: 3260, categoryId: "category-1", specialStatus: null },
          { amount: null, categoryId: null, specialStatus: null },
        ],
        merchantId: "merchant-1",
        note: null,
        payments: [{ accountId: "account-1", amount: null }],
        type: "expense",
      }),
    ).toEqual({
      accountIds: ["account-1"],
      categoryIds: ["category-1"],
      merchantIds: ["merchant-1"],
    });
  });

  it("账户周转用到转出与转入账户", () => {
    expect(
      recurringTemplateReferences({
        accountId: "account-1",
        note: null,
        transferAmount: 0,
        transferFeeAmount: null,
        transferTargetAccountId: "account-2",
        transferTargetAmount: null,
        type: "transfer",
      }).accountIds,
    ).toEqual(["account-1", "account-2"]);
  });
});
