import { describe, expect, it } from "vitest";

import { buildPendingTransactionItem } from "./pendingTransactionItem";

const lookups = {
  accounts: [
    { currency: "JPY", id: "account-cash", name: "现金" },
    { currency: "JPY", id: "account-card", name: "信用卡" },
    { currency: "USD", id: "account-usd", name: "美元账户" },
  ],
  categories: [
    {
      id: "category-food",
      name: "餐饮",
      parentId: "category-life",
      parentName: "生活",
      type: "expense" as const,
    },
    {
      id: "category-refund",
      name: "退款",
      parentId: null,
      parentName: null,
      type: "income" as const,
    },
  ],
  merchants: [{ icon_url: "/icon.png", id: "merchant-1", name: "便利店" }],
};

describe("buildPendingTransactionItem", () => {
  it("普通记录：用选项查出名字，金额按明细收支合计，多账户显示账户数", () => {
    const item = buildPendingTransactionItem({
      createdAt: Date.UTC(2026, 11, 22),
      id: "request-1",
      lookups,
      values: {
        items: [
          { amount: 1200, categoryId: "category-food" },
          { amount: 200, categoryId: "category-refund" },
        ],
        merchantId: "merchant-1",
        note: "午饭",
        payments: [
          { accountId: "account-cash", amount: "500" },
          { accountId: "account-card", amount: "500" },
        ],
        transactionAt: "2026-12-22T03:00:00.000Z",
        type: "expense",
      },
    });

    expect(item).toMatchObject({
      account_currency: "JPY",
      amount: "1000",
      created_at: "2026-12-22T00:00:00.000Z",
      id: "request-1",
      merchant_icon_url: "/icon.png",
      merchant_name: "便利店",
      note: "午饭",
      transaction_at: "2026-12-22T03:00:00.000Z",
      type: "expense",
    });
    expect(item.account_name).toContain("现金");
    expect(item.categoryItems).toMatchObject([
      {
        categoryName: "餐饮",
        categoryType: "expense",
        parentCategoryName: "生活",
      },
      { categoryName: "退款", categoryType: "income" },
    ]);
  });

  it("转账：显示「转出 → 转入」账户，带上转入金额币种与手续费", () => {
    const item = buildPendingTransactionItem({
      createdAt: 0,
      id: "request-2",
      lookups,
      values: {
        accountId: "account-cash",
        note: null,
        transactionAt: "2026-12-22T03:00:00.000Z",
        transferAmount: 15000,
        transferFeeAmount: 110,
        transferTargetAccountId: "account-usd",
        transferTargetAmount: 100,
        type: "transfer",
      },
    });

    expect(item).toMatchObject({
      account_name: "现金 → 美元账户",
      amount: "15000",
      transferFeeAmount: "110",
      transferTargetAmount: "100",
      transferTargetCurrency: "USD",
      type: "transfer",
    });
  });

  it("报销明细显示报销标签并按全额抵消，原金额保留", () => {
    const item = buildPendingTransactionItem({
      createdAt: Date.UTC(2026, 11, 24),
      id: "request-reimbursement",
      lookups,
      values: {
        items: [
          {
            amount: 41.25,
            categoryId: "category-refund",
            manuallySettled: true,
            reimbursementItemId: "expense-item",
          },
        ],
        merchantId: "merchant-1",
        note: "",
        payments: [{ accountId: "account-usd", amount: null }],
        transactionAt: "2026-12-24T03:00:00.000Z",
        type: "income",
      },
    });

    expect(item).toMatchObject({
      amount: "0",
      originalAmount: "41.25",
      originalType: "income",
      type: "income",
    });
    expect(item.categoryItems[0]).toMatchObject({
      businessNetAmount: "0",
      businessStatus: { incomeLinkRole: "reimbursement" },
    });
  });
});
