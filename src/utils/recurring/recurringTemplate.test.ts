import { describe, expect, it } from "vitest";

import type { RecurringTemplate } from "internal/recurring";

import {
  templateAmount,
  templateFromForm,
  templateToDraft,
} from "./recurringTemplate";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

function normalForm(amounts: string[]) {
  const formData = new FormData();
  formData.set("type", "expense");
  formData.set("transactionAt", "2026-12-23T10:30:00");
  formData.set("timeZoneOffsetMinutes", "-540");
  formData.set("accountId", id(1));
  formData.set("merchantId", id(2));
  formData.set("note", "");
  for (const amount of amounts) {
    formData.append("itemCategoryId", id(3));
    formData.append("itemAmount", amount);
  }
  return formData;
}

function transferForm(amount: string) {
  const formData = new FormData();
  formData.set("type", "transfer");
  formData.set("transactionAt", "2026-12-23T10:30:00");
  formData.set("timeZoneOffsetMinutes", "-540");
  formData.set("accountId", id(1));
  formData.set("transferTargetAccountId", id(2));
  formData.set("transferAmount", amount);
  return formData;
}

describe("templateFromForm", () => {
  it("记一笔的内容转为定期记账的内容", () => {
    expect(templateFromForm(normalForm(["85000"]))).toEqual({
      ok: true,
      template: {
        items: [{ amount: 85000, categoryId: id(3), specialStatus: null }],
        merchantId: id(2),
        note: null,
        payments: [{ accountId: id(1), amount: null }],
        type: "expense",
      },
    });
  });

  it("金额可以是 0（普通记录和转账）", () => {
    const normal = templateFromForm(normalForm(["0"]));
    expect(
      normal.ok && normal.template.type !== "transfer"
        ? normal.template.items[0].amount
        : null,
    ).toBe(0);
    expect(templateFromForm(transferForm("0"))).toMatchObject({
      ok: true,
      template: { transferAmount: 0, type: "transfer" },
    });
  });

  it("分类、金额空着时存成待输入（null），转账金额空着存成 0", () => {
    const form = normalForm([]);
    form.append("itemCategoryId", "");
    form.append("itemAmount", "");
    form.append("itemCategoryId", id(3));
    form.append("itemAmount", "500");
    expect(templateFromForm(form)).toMatchObject({
      ok: true,
      template: {
        items: [
          { amount: null, categoryId: null },
          { amount: 500, categoryId: id(3) },
        ],
      },
    });
    expect(templateFromForm(transferForm(""))).toMatchObject({
      ok: true,
      template: { transferAmount: 0 },
    });
  });
});

describe("templateToDraft / templateAmount", () => {
  const transfer: RecurringTemplate = {
    accountId: id(1),
    note: null,
    transferAmount: 30000,
    transferFeeAmount: null,
    transferTargetAccountId: id(2),
    transferTargetAmount: null,
    type: "transfer",
  };

  it("内容带回小票，时间为到期日", () => {
    expect(
      templateToDraft(transfer, "2026-12-28T00:00:00+09:00"),
    ).toMatchObject({
      kind: "transfer",
      values: {
        transferAmount: "30000",
        transactionAt: "2026-12-28T00:00:00+09:00",
      },
    });
  });

  it("记账时金额 0 留空，这次再填", () => {
    expect(
      templateToDraft(
        { ...transfer, transferAmount: 0 },
        "2026-12-28T00:00:00+09:00",
        { zeroAsEmpty: true },
      ),
    ).toMatchObject({ kind: "transfer", values: { transferAmount: "" } });
    expect(
      templateToDraft(
        {
          items: [
            { amount: 0, categoryId: id(3), specialStatus: null },
            { amount: 50, categoryId: id(4), specialStatus: null },
          ],
          merchantId: null,
          note: null,
          payments: [{ accountId: id(1), amount: null }],
          type: "expense",
        },
        "2026-12-28T00:00:00+09:00",
        { zeroAsEmpty: true },
      ),
    ).toMatchObject({
      kind: "normal",
      values: { items: [{ amount: "" }, { amount: "50" }] },
    });
  });

  it("待输入的明细带回小票时分类、金额都空着", () => {
    expect(
      templateToDraft(
        {
          items: [{ amount: null, categoryId: null, specialStatus: null }],
          merchantId: null,
          note: null,
          payments: [{ accountId: id(1), amount: null }],
          type: "expense",
        },
        "2026-12-28T00:00:00+09:00",
      ),
    ).toMatchObject({
      kind: "normal",
      values: { items: [{ amount: "", categoryId: "" }] },
    });
  });

  it("金额合计", () => {
    expect(templateAmount(transfer)).toBe(30000);
    expect(
      templateAmount({
        items: [
          { amount: 100, categoryId: id(3), specialStatus: null },
          { amount: 50, categoryId: id(4), specialStatus: null },
        ],
        merchantId: null,
        note: null,
        payments: [{ accountId: id(1), amount: null }],
        type: "expense",
      }),
    ).toBe(150);
  });
});
