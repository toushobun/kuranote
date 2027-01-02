import { describe, expect, it } from "vitest";

import type { RecurringTemplate } from "internal/recurring";

import {
  accountOptionsForRecurring,
  allAccountOptions,
} from "./recurringAccountOptions";

const view = {
  accountOptions: [{ id: "cash" }],
  disabledAccountOptions: [{ id: "old-card" }, { id: "old-bank" }],
};

const transfer: RecurringTemplate = {
  accountId: "old-bank",
  note: null,
  transferAmount: 0,
  transferFeeAmount: null,
  transferTargetAccountId: "cash",
  transferTargetAmount: null,
  type: "transfer",
};

describe("recurringAccountOptions", () => {
  it("查名称时包含停用的账户", () => {
    expect(allAccountOptions(view).map((account) => account.id)).toEqual([
      "cash",
      "old-card",
      "old-bank",
    ]);
  });

  it("定期记账只带上内容里用到的停用账户", () => {
    expect(
      accountOptionsForRecurring(view, transfer).map((account) => account.id),
    ).toEqual(["cash", "old-bank"]);
  });

  it("没有定期记账内容时只有可选的账户", () => {
    expect(accountOptionsForRecurring(view, null)).toBe(view.accountOptions);
  });
});
