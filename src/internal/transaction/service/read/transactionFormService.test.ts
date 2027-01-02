// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import type { AccountSummary } from "internal/account";
import type { TransactionItemDbRow } from "internal/db-types";
import type { CurrentLedger } from "internal/ledger";
import type { TransactionIncomeLinkRepository } from "internal/transaction/repository/transactionIncomeLinkRepository";
import type { TransactionFormRepository } from "internal/transaction/repository/transactionRepository";
import type { TransferEditInitialValues } from "internal/transaction/service/read/transactionReadModels";
import {
  formatEditableAmount,
  getEditTransactionEntryView,
  getEditTransactionView,
  getNewTransactionView,
} from "internal/transaction/service/read/transactionFormService";
import type { TransactionReadDependencies } from "internal/transaction/service/read/transactionContext";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const otherUserId = "00000000-0000-4000-8000-000000000099";
const transactionRecordId = "00000000-0000-4000-8000-000000009999";
const accountId = "00000000-0000-4000-8000-000000000045";
const targetAccountId = "00000000-0000-4000-8000-000000000046";
const parentCategoryId = "00000000-0000-4000-8000-000000005001";
const categoryId = "00000000-0000-4000-8000-000000005072";
const incomeCategoryId = "00000000-0000-4000-8000-000000005073";
const incomeItemId = "00000000-0000-4000-8000-000000008001";
const linkedExpenseItemId = "00000000-0000-4000-8000-000000008002";
const merchantId = "00000000-0000-4000-8000-000000001001";
const updatedAt = "2026-08-21T01:00:00.000Z";

describe("formatEditableAmount", () => {
  it.each([
    ["JPY", "1.000", "1"],
    ["USD", "1.230", "1.23"],
    ["KWD", "1.234", "1.234"],
  ])("按 %s 的小数位数格式化编辑金额", (currency, amount, expected) => {
    expect(formatEditableAmount(amount, currency)).toBe(expected);
  });
});

const currentLedger: CurrentLedger = {
  baseCurrency: "JPY",
  currentUserRole: "member",
  id: ledgerId,
  multiAccountPaymentEnabled: true,
  name: "家庭账本",
  transactionItemSpecialStatusEnabled: true,
};

function createRepository(
  overrides: Partial<TransactionFormRepository> = {},
): TransactionFormRepository {
  return {
    countAttachments: vi.fn().mockResolvedValue(0),
    findImportSource: vi.fn().mockResolvedValue(null),
    findUserSummaries: vi.fn().mockResolvedValue([]),
    listActiveMemberIds: vi.fn().mockResolvedValue([]),
    findActiveRecord: vi.fn().mockResolvedValue(null),
    listItems: vi.fn().mockResolvedValue([]),
    listPayments: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

const merchantTag = {
  icon: "supermarket",
  id: "00000000-0000-4000-8000-000000000901",
  merchant_count: 1,
  name: "超市",
  sort_order: 0,
};

function transactionContext(accounts: AccountSummary[]) {
  return {
    accounts,
    accountColorById: new Map<string, string>(),
    holderIdsByAccountId: new Map<string, string[]>(),
    showRecorder: true,
  };
}

function createDependencies(repository: TransactionFormRepository) {
  return {
    accountQueryService: {
      getTransactionContext: vi.fn().mockResolvedValue(transactionContext([])),
      listTransactionHolderOptions: vi.fn().mockResolvedValue([]),
      listTransactionOptionsWithHolders: vi.fn().mockResolvedValue([
        {
          currency: "JPY",
          holders: [{ display_name: "我" }],
          id: accountId,
          name: "现金",
        },
        { currency: "JPY", holders: [], id: targetAccountId, name: "储蓄" },
      ]),
      listTransactionOptions: vi.fn().mockResolvedValue([
        { currency: "JPY", id: accountId, name: "现金" },
        { currency: "JPY", id: targetAccountId, name: "储蓄" },
      ]),
    },
    categoryQueryService: {
      findSummariesByIds: vi.fn(),
      listActiveSummaries: vi.fn().mockResolvedValue([
        {
          id: parentCategoryId,
          name: "餐饮",
          parent_id: null,
          type: "expense",
        },
        {
          icon_name: "bento",
          id: categoryId,
          name: "午餐",
          parent_id: parentCategoryId,
          type: "expense",
        },
      ]),
    },
    currentUserId: userId,
    merchantQueryService: {
      findSummariesByIds: vi.fn(),
      listActiveOptionsWithTags: vi.fn().mockResolvedValue({
        merchants: [
          {
            icon_url: null,
            id: merchantId,
            name: "便利店",
            tags: [merchantTag],
          },
        ],
        tags: [merchantTag],
      }),
      listActiveOptions: vi
        .fn()
        .mockResolvedValue([
          { icon_url: null, id: merchantId, name: "便利店" },
        ]),
    },
    transactionRepository: repository,
  } satisfies TransactionReadDependencies<TransactionFormRepository>;
}

function createLinkedDependencies({
  incomeLinkRepository,
  itemOverrides,
}: {
  incomeLinkRepository?: TransactionIncomeLinkRepository;
  itemOverrides: Partial<TransactionItemDbRow>;
}) {
  const repository: TransactionFormRepository = {
    countAttachments: vi.fn().mockResolvedValue(0),
    findImportSource: vi.fn().mockResolvedValue(null),
    findUserSummaries: vi.fn().mockResolvedValue([]),
    listActiveMemberIds: vi.fn().mockResolvedValue([]),
    findActiveRecord: vi.fn().mockResolvedValue({
      created_at: "2026-08-03T01:00:00.000Z",
      created_by: userId,
      id: transactionRecordId,
      merchant_id: null,
      note: null,
      transaction_at: "2026-08-03T01:00:00.000Z",
      type: "normal",
    }),
    listItems: vi.fn().mockResolvedValue([
      {
        account_id: accountId,
        amount: "1000",
        balance_delta: "-1000",
        category_id: categoryId,
        id: incomeItemId,
        note: null,
        transaction_record_id: transactionRecordId,
        updated_at: updatedAt,
        ...itemOverrides,
      },
    ]),
    listPayments: vi.fn().mockResolvedValue([
      {
        account_id: accountId,
        amount: "1000",
        balance_delta: "-1000",
        sort_order: 0,
        transaction_record_id: transactionRecordId,
      },
    ]),
  };

  return {
    accountQueryService: {
      getTransactionContext: vi.fn(),
      listTransactionHolderOptions: vi.fn().mockResolvedValue([]),
      listTransactionOptionsWithHolders: vi.fn(),
      listTransactionOptions: vi
        .fn()
        .mockResolvedValue([{ currency: "JPY", id: accountId, name: "现金" }]),
    },
    categoryQueryService: {
      findSummariesByIds: vi.fn(),
      listActiveSummaries: vi.fn().mockResolvedValue([
        {
          id: categoryId,
          name: "餐饮",
          parent_id: null,
          type: "expense",
        },
        {
          id: incomeCategoryId,
          name: "退款收入",
          parent_id: null,
          type: "income",
        },
      ]),
    },
    currentUserId: userId,
    merchantQueryService: {
      findSummariesByIds: vi.fn(),
      listActiveOptionsWithTags: vi.fn(),
      listActiveOptions: vi.fn().mockResolvedValue([]),
    },
    transactionIncomeLinkRepository: incomeLinkRepository,
    transactionRepository: repository,
  };
}

describe("getEditTransactionView", () => {
  it("普通交易还原表单和编辑权限", async () => {
    const repository = createRepository({
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: otherUserId,
        id: transactionRecordId,
        merchant_id: merchantId,
        note: "午餐",
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "normal",
      }),
      listItems: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "1200.00",
          balance_delta: "-1200.00",
          business_net_amount: "1200",
          category_id: categoryId,
          note: null,
          special_status: "pending_reimbursement",
          transaction_record_id: transactionRecordId,
        },
      ]),
      listPayments: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "1200.00",
          balance_delta: "-1200.00",
          sort_order: 0,
          transaction_record_id: transactionRecordId,
        },
      ]),
    });

    const view = await getEditTransactionView(
      createDependencies(repository),
      currentLedger,
      transactionRecordId,
    );

    expect(view).not.toBeNull();
    expect(view).toMatchObject({
      canDelete: false,
      editRestriction: "permission",
      initialValues: {
        payments: [{ accountId, amount: "1200" }],
        items: [
          { amount: "1200", categoryId, specialStatus: "pendingReimbursement" },
        ],
        merchantId,
        note: "午餐",
        transactionRecordId,
        type: "expense",
      },
      ledgerName: "家庭账本",
      multiAccountPaymentEnabled: true,
      transactionItemSpecialStatusEnabled: true,
    });
    if (
      !view ||
      (view.initialValues.type !== "expense" &&
        view.initialValues.type !== "income")
    ) {
      throw new Error("预期普通交易编辑视图");
    }
    expect(view.initialValues.items[0]?.businessNetAmount).toBeUndefined();
  });

  it("读出小票底部的记录人、修改人、导入来源与是否 AI 代记（#712）", async () => {
    const repository = createRepository({
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: otherUserId,
        created_via_api_token: true,
        id: transactionRecordId,
        merchant_id: merchantId,
        note: null,
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "normal",
        updated_at: "2026-06-05T02:00:00.000Z",
        updated_by: userId,
        updated_via_api_token: false,
      }),
      findImportSource: vi.fn().mockResolvedValue("suishouji"),
      findUserSummaries: vi.fn().mockResolvedValue([
        { display_color: null, display_name: "小布", id: otherUserId },
        { display_color: null, display_name: "鄧淞文", id: userId },
      ]),
      listActiveMemberIds: vi.fn().mockResolvedValue([userId, otherUserId]),
      listItems: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "1200.00",
          balance_delta: "-1200.00",
          category_id: categoryId,
          note: null,
          special_status: null,
          transaction_record_id: transactionRecordId,
        },
      ]),
      listPayments: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "1200.00",
          balance_delta: "-1200.00",
          sort_order: 0,
          transaction_record_id: transactionRecordId,
        },
      ]),
    });

    const view = await getEditTransactionView(
      createDependencies(repository),
      currentLedger,
      transactionRecordId,
    );

    expect(view?.recordMeta).toEqual({
      createdAt: "2026-06-04T01:00:00.000Z",
      createdByName: "小布",
      createdViaApiToken: true,
      importSource: "suishouji",
      updated: {
        at: "2026-06-05T02:00:00.000Z",
        byName: "鄧淞文",
        viaApiToken: false,
      },
    });
    expect(repository.findImportSource).toHaveBeenCalledWith(
      ledgerId,
      transactionRecordId,
    );
    expect(repository.findUserSummaries).toHaveBeenCalledWith(ledgerId, [
      otherUserId,
      userId,
    ]);
  });

  it("普通交易回填被其他记录退款 / 报销核销的金额，没有时为 0", async () => {
    const repository = createRepository({
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: userId,
        id: transactionRecordId,
        merchant_id: merchantId,
        note: "",
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "normal",
      }),
      listItems: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "10000.00",
          balance_delta: "-10000.00",
          business_net_amount: "5000",
          category_id: categoryId,
          note: null,
          refunded_amount: "3000",
          reimbursement_amount: "2000",
          special_status: null,
          transaction_record_id: transactionRecordId,
        },
        {
          account_id: accountId,
          amount: "800.00",
          balance_delta: "-800.00",
          business_net_amount: "800",
          category_id: categoryId,
          note: null,
          special_status: null,
          transaction_record_id: transactionRecordId,
        },
      ]),
      listPayments: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "10800.00",
          balance_delta: "-10800.00",
          sort_order: 0,
          transaction_record_id: transactionRecordId,
        },
      ]),
    });

    const view = await getEditTransactionView(
      createDependencies(repository),
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      initialValues: {
        items: [
          {
            businessNetAmount: "5000",
            refundedAmount: "3000",
            reimbursementAmount: "2000",
          },
          { refundedAmount: "0", reimbursementAmount: "0" },
        ],
      },
    });
  });

  it("普通交易引用已归档账户时禁止编辑", async () => {
    const repository = createRepository({
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: userId,
        id: transactionRecordId,
        merchant_id: merchantId,
        note: "美元消费",
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "normal",
      }),
      listItems: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "1234.56",
          balance_delta: "-1234.56",
          category_id: categoryId,
          note: null,
          transaction_record_id: transactionRecordId,
        },
      ]),
      listPayments: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "1234.56",
          balance_delta: "-1234.56",
          sort_order: 0,
          transaction_record_id: transactionRecordId,
        },
      ]),
    });
    const dependencies = createDependencies(repository);
    vi.mocked(
      dependencies.accountQueryService.listTransactionOptions,
    ).mockResolvedValue([
      { currency: "JPY", id: targetAccountId, name: "储蓄" },
    ]);

    const view = await getEditTransactionView(
      dependencies,
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      canDelete: true,
      editRestriction: "archivedAccount",
    });
  });

  it("付款账户已归档时仍按账户实际币种还原金额，不用账本默认币种", async () => {
    const usdAccount = { currency: "USD", id: accountId, name: "美元卡" };
    const countAttachments = vi.fn().mockResolvedValue(2);
    const repository = createRepository({
      countAttachments,
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: userId,
        id: transactionRecordId,
        merchant_id: merchantId,
        note: "美元消费",
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "normal",
      }),
      listItems: vi.fn().mockResolvedValue([
        {
          account_id: null,
          amount: "12.50",
          balance_delta: null,
          category_id: categoryId,
          note: null,
          transaction_record_id: transactionRecordId,
        },
      ]),
      listPayments: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "12.50",
          balance_delta: "-12.50",
          sort_order: 0,
          transaction_record_id: transactionRecordId,
        },
      ]),
    });
    const dependencies = createDependencies(repository);
    // 账本默认 JPY，美元卡已归档，不在账户选项里。
    dependencies.accountQueryService.listTransactionOptionsWithHolders.mockResolvedValue(
      [{ currency: "JPY", holders: [], id: targetAccountId, name: "储蓄" }],
    );
    dependencies.accountQueryService.getTransactionContext.mockResolvedValue(
      transactionContext([usdAccount]),
    );

    const view = await getEditTransactionEntryView(
      dependencies,
      currentLedger,
      transactionRecordId,
    );

    expect(
      dependencies.accountQueryService.getTransactionContext,
    ).toHaveBeenCalledWith({
      accountIds: [accountId],
      ledgerId,
      userId,
    });
    // 照片张数与记录并行读取，供编辑页判断是否需要读取照片。
    expect(countAttachments).toHaveBeenCalledWith(
      ledgerId,
      transactionRecordId,
    );
    expect(view).toMatchObject({
      archivedAccountOptions: [usdAccount],
      attachmentCount: 2,
      editRestriction: "archivedAccount",
      initialValues: {
        items: [{ amount: "12.5" }],
        payments: [{ accountId, amount: "12.5" }],
      },
    });
  });

  it("正确还原转账的转出、转入账户和金额", async () => {
    const repository = createRepository({
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: userId,
        id: transactionRecordId,
        merchant_id: null,
        note: "账户调拨",
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "transfer",
      }),
      listItems: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "5000.12",
          balance_delta: "-5000.12",
          category_id: null,
          note: null,
          transaction_record_id: transactionRecordId,
        },
        {
          account_id: targetAccountId,
          amount: "5000.12",
          balance_delta: "5000.12",
          category_id: null,
          note: null,
          transaction_record_id: transactionRecordId,
        },
      ]),
    });

    const dependencies = createDependencies(repository);
    vi.mocked(
      dependencies.accountQueryService.listTransactionOptions,
    ).mockResolvedValue([
      { currency: "KWD", id: accountId, name: "现金" },
      { currency: "KWD", id: targetAccountId, name: "储蓄" },
    ]);

    const view = await getEditTransactionView(
      dependencies,
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({ canDelete: true, editRestriction: null });
    expect(view?.initialValues).toEqual({
      accountId,
      note: "账户调拨",
      transactionAt: "2026-06-04T01:30:05.000Z",
      transactionRecordId,
      transferAmount: "5000.12",
      transferTargetAmount: "5000.12",
      transferTargetAccountId: targetAccountId,
      type: "transfer",
    } satisfies TransferEditInitialValues);
  });

  const transferPrincipalItems: TransactionItemDbRow[] = [
    {
      account_id: accountId,
      amount: "10000.00",
      balance_delta: "-10000.00",
      category_id: null,
      note: null,
      transaction_record_id: transactionRecordId,
    },
    {
      account_id: targetAccountId,
      amount: "10000.00",
      balance_delta: "10000.00",
      category_id: null,
      note: null,
      transaction_record_id: transactionRecordId,
    },
  ];
  const transferFeeItem: TransactionItemDbRow = {
    account_id: accountId,
    amount: "220.00",
    balance_delta: "-220.00",
    category_id: categoryId,
    note: null,
    transaction_record_id: transactionRecordId,
  };

  function createFeeTransferRepository(
    items: TransactionItemDbRow[],
    createdBy = userId,
  ) {
    return createRepository({
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: createdBy,
        id: transactionRecordId,
        merchant_id: null,
        note: "转账测试",
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "transfer",
      }),
      listItems: vi.fn().mockResolvedValue(items),
    });
  }

  it("带手续费的转账可读取编辑视图并还原手续费金额", async () => {
    const view = await getEditTransactionView(
      createDependencies(
        createFeeTransferRepository([
          ...transferPrincipalItems,
          transferFeeItem,
        ]),
      ),
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      editRestriction: null,
      initialValues: {
        type: "transfer",
        transferAmount: "10000",
        transferTargetAmount: "10000",
        transferFeeAmount: "220",
      },
    });
  });

  it("带手续费的转账可读取只读视图并还原手续费金额", async () => {
    const view = await getEditTransactionEntryView(
      createDependencies(
        createFeeTransferRepository(
          [...transferPrincipalItems, transferFeeItem],
          otherUserId,
        ),
      ),
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      editRestriction: "permission",
      initialValues: {
        type: "transfer",
        transferFeeAmount: "220",
      },
    });
  });

  it.each([
    {
      reason: "三条本金",
      items: [...transferPrincipalItems, transferPrincipalItems[0]],
    },
    {
      reason: "超过三条明细",
      items: [
        ...transferPrincipalItems,
        transferFeeItem,
        transferPrincipalItems[0],
      ],
    },
    {
      reason: "两条手续费",
      items: [...transferPrincipalItems, transferFeeItem, transferFeeItem],
    },
  ])("转账含$reason时返回 null", async ({ items }) => {
    const view = await getEditTransactionView(
      createDependencies(createFeeTransferRepository(items)),
      currentLedger,
      transactionRecordId,
    );
    expect(view).toBeNull();
  });

  it("转账引用已归档账户时禁止编辑且权限限制优先", async () => {
    const repository = createRepository({
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: userId,
        id: transactionRecordId,
        merchant_id: null,
        note: "账户调拨",
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "transfer",
      }),
      listItems: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "5000.00",
          balance_delta: "-5000.00",
          category_id: null,
          note: null,
          transaction_record_id: transactionRecordId,
        },
        {
          account_id: targetAccountId,
          amount: "5000.00",
          balance_delta: "5000.00",
          category_id: null,
          note: null,
          transaction_record_id: transactionRecordId,
        },
      ]),
    });
    const dependencies = createDependencies(repository);
    vi.mocked(
      dependencies.accountQueryService.listTransactionOptions,
    ).mockResolvedValue([{ currency: "JPY", id: accountId, name: "现金" }]);
    const archivedTarget = {
      currency: "JPY",
      id: targetAccountId,
      name: "旧储蓄",
    };
    dependencies.accountQueryService.getTransactionContext.mockResolvedValue(
      transactionContext([archivedTarget]),
    );

    const view = await getEditTransactionView(
      dependencies,
      currentLedger,
      transactionRecordId,
    );

    // 已归档的转入账户另外读取，只读详情显示原账户名称（#966）。
    expect(
      dependencies.accountQueryService.getTransactionContext,
    ).toHaveBeenCalledWith({
      accountIds: [targetAccountId],
      ledgerId,
      userId,
    });
    expect(view).toMatchObject({
      archivedAccountOptions: [archivedTarget],
      canDelete: true,
      editRestriction: "archivedAccount",
    });

    vi.mocked(repository.findActiveRecord).mockResolvedValue({
      created_at: "2026-06-04T01:00:00.000Z",
      created_by: otherUserId,
      id: transactionRecordId,
      merchant_id: null,
      note: "账户调拨",
      transaction_at: "2026-06-04T01:30:05.000Z",
      ledger_rate: 1,
      record_currency: null,
      type: "transfer",
    });
    const permissionView = await getEditTransactionView(
      dependencies,
      currentLedger,
      transactionRecordId,
    );

    expect(permissionView).toMatchObject({
      canDelete: false,
      editRestriction: "permission",
    });
  });

  function createMultiAccountRepository(secondAccountId: string) {
    return createRepository({
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: userId,
        id: transactionRecordId,
        merchant_id: merchantId,
        note: "共同支付",
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "normal",
        updated_at: updatedAt,
      }),
      listItems: vi.fn().mockResolvedValue([
        {
          account_id: null,
          amount: "1200.00",
          balance_delta: null,
          category_id: categoryId,
          note: null,
          transaction_record_id: transactionRecordId,
        },
      ]),
      listPayments: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "500.00",
          balance_delta: "-500.00",
          sort_order: 0,
          transaction_record_id: transactionRecordId,
        },
        {
          account_id: secondAccountId,
          amount: "700.00",
          balance_delta: "-700.00",
          sort_order: 1,
          transaction_record_id: transactionRecordId,
        },
      ]),
    });
  }

  it("多账户付款明细中任一账户已归档时整笔只读", async () => {
    const secondAccountId = "00000000-0000-4000-8000-000000000047";
    const dependencies = createDependencies(
      createMultiAccountRepository(secondAccountId),
    );
    vi.mocked(
      dependencies.accountQueryService.listTransactionOptions,
    ).mockResolvedValue([{ currency: "JPY", id: accountId, name: "现金" }]);

    const view = await getEditTransactionView(
      dependencies,
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      canDelete: true,
      editRestriction: "archivedAccount",
      initialValues: {
        payments: [
          { accountId, amount: "500" },
          { accountId: secondAccountId, amount: "700" },
        ],
      },
    });
  });

  it("多账户记录可以编辑，按录入顺序回填付款明细与记录版本", async () => {
    const view = await getEditTransactionView(
      createDependencies(createMultiAccountRepository(targetAccountId)),
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      canDelete: true,
      editRestriction: null,
      initialValues: {
        expectedRecordUpdatedAt: updatedAt,
        payments: [
          { accountId, amount: "500" },
          { accountId: targetAccountId, amount: "700" },
        ],
      },
    });
  });

  it("转账明细结构损坏时返回 null", async () => {
    const repository = createRepository({
      findActiveRecord: vi.fn().mockResolvedValue({
        created_at: "2026-06-04T01:00:00.000Z",
        created_by: userId,
        id: transactionRecordId,
        merchant_id: null,
        note: null,
        transaction_at: "2026-06-04T01:30:05.000Z",
        type: "transfer",
      }),
      listItems: vi.fn().mockResolvedValue([
        {
          account_id: accountId,
          amount: "5000.00",
          balance_delta: "-5000.00",
          category_id: null,
          note: null,
          transaction_record_id: transactionRecordId,
        },
      ]),
    });

    await expect(
      getEditTransactionView(
        createDependencies(repository),
        currentLedger,
        transactionRecordId,
      ),
    ).resolves.toBeNull();
  });
});

describe("getNewTransactionView", () => {
  it("账户带持有人、商家带商家分类、分类带图标", async () => {
    const dependencies = createDependencies(createRepository());

    const view = await getNewTransactionView(dependencies, currentLedger);

    expect(view.accountOptions[0]).toEqual({
      currency: "JPY",
      holders: [{ display_name: "我" }],
      id: accountId,
      name: "现金",
    });
    expect(view.merchantOptions).toEqual([
      { icon_url: null, id: merchantId, name: "便利店", tags: [merchantTag] },
    ]);
    expect(view.merchantTags).toEqual([merchantTag]);
    expect(view.ledgerId).toBe(currentLedger.id);
    expect(view.categoryOptions[0]).toMatchObject({
      iconName: "bento",
      id: categoryId,
    });
    expect(
      dependencies.accountQueryService.listTransactionOptions,
    ).not.toHaveBeenCalled();
    expect(
      dependencies.merchantQueryService.listActiveOptions,
    ).not.toHaveBeenCalled();
  });

  it("停用的账户不在可选账户里，另外带出供定期记账显示名称（#1597）", async () => {
    const dependencies = createDependencies(createRepository());
    vi.mocked(
      dependencies.accountQueryService.listTransactionOptionsWithHolders,
    ).mockResolvedValue([
      { currency: "JPY", holders: [], id: accountId, name: "现金" },
      {
        currency: "JPY",
        holders: [],
        id: targetAccountId,
        is_disabled: true,
        name: "旧卡",
      },
    ] as never);

    const view = await getNewTransactionView(dependencies, currentLedger);

    expect(view.accountOptions.map((account) => account.id)).toEqual([
      accountId,
    ]);
    expect(view.disabledAccountOptions.map((account) => account.id)).toEqual([
      targetAccountId,
    ]);
  });

  it.each([
    [true, true],
    [false, false],
    [undefined, false],
  ])(
    "账本多账户付款开关 %s 时表单选项为 %s",
    async (multiAccountPaymentEnabled, expected) => {
      const view = await getNewTransactionView(
        createDependencies(createRepository()),
        { ...currentLedger, multiAccountPaymentEnabled },
      );

      expect(view.multiAccountPaymentEnabled).toBe(expected);
    },
  );
});

describe("getEditTransactionEntryView", () => {
  it("编辑记账页的选项与新增记账一致，并带账本 ID（#962）", async () => {
    const dependencies = createDependencies(
      createRepository({
        findActiveRecord: vi.fn().mockResolvedValue({
          created_at: "2026-06-04T01:00:00.000Z",
          created_by: userId,
          id: transactionRecordId,
          merchant_id: merchantId,
          note: null,
          transaction_at: "2026-06-04T01:30:05.000Z",
          type: "normal",
        }),
        listItems: vi.fn().mockResolvedValue([
          {
            account_id: accountId,
            amount: "1200.00",
            balance_delta: "-1200.00",
            category_id: categoryId,
            note: null,
            transaction_record_id: transactionRecordId,
          },
        ]),
        listPayments: vi.fn().mockResolvedValue([
          {
            account_id: accountId,
            amount: "1200.00",
            balance_delta: "-1200.00",
            sort_order: 0,
            transaction_record_id: transactionRecordId,
          },
        ]),
      }),
    );

    const view = await getEditTransactionEntryView(
      dependencies,
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      editRestriction: null,
      initialValues: { merchantId, transactionRecordId, type: "expense" },
      ledgerId: currentLedger.id,
      merchantOptions: [
        { icon_url: null, id: merchantId, name: "便利店", tags: [merchantTag] },
      ],
      merchantTags: [merchantTag],
    });
    expect(view?.accountOptions[0]).toEqual({
      currency: "JPY",
      holders: [{ display_name: "我" }],
      id: accountId,
      name: "现金",
    });
    expect(
      dependencies.accountQueryService.listTransactionOptions,
    ).not.toHaveBeenCalled();
  });

  it("记录用到的停用账户照常可选、可编辑，其他停用账户不出现（#1597）", async () => {
    const dependencies = createDependencies(
      createRepository({
        findActiveRecord: vi.fn().mockResolvedValue({
          created_at: "2026-06-04T01:00:00.000Z",
          created_by: userId,
          id: transactionRecordId,
          merchant_id: merchantId,
          note: null,
          transaction_at: "2026-06-04T01:30:05.000Z",
          type: "normal",
        }),
        listItems: vi.fn().mockResolvedValue([
          {
            account_id: accountId,
            amount: "1200.00",
            balance_delta: "-1200.00",
            category_id: categoryId,
            note: null,
            transaction_record_id: transactionRecordId,
          },
        ]),
        listPayments: vi.fn().mockResolvedValue([
          {
            account_id: accountId,
            amount: "1200.00",
            balance_delta: "-1200.00",
            sort_order: 0,
            transaction_record_id: transactionRecordId,
          },
        ]),
      }),
    );
    vi.mocked(
      dependencies.accountQueryService.listTransactionOptionsWithHolders,
    ).mockResolvedValue([
      {
        currency: "JPY",
        holders: [],
        id: accountId,
        is_disabled: true,
        name: "现金",
      },
      {
        currency: "JPY",
        holders: [],
        id: targetAccountId,
        is_disabled: true,
        name: "旧卡",
      },
    ] as never);

    const view = await getEditTransactionEntryView(
      dependencies,
      currentLedger,
      transactionRecordId,
    );

    expect(view?.editRestriction).toBeNull();
    expect(view?.accountOptions.map((account) => account.id)).toEqual([
      accountId,
    ]);
  });

  it("记录不存在时返回 null", async () => {
    await expect(
      getEditTransactionEntryView(
        createDependencies(createRepository()),
        currentLedger,
        transactionRecordId,
      ),
    ).resolves.toBeNull();
  });
});

describe("getEditTransactionView income links", () => {
  it.each([
    ["refund", "100"],
    ["reimbursement", "100"],
    ["refund", "0"],
    ["reimbursement", "0"],
  ] as const)(
    "%s 金额为 %s 时编辑原支出补齐商家头像及归档付款账户信息",
    async (kind, amount) => {
      const linkedItem = {
        accountId: targetAccountId,
        amount: "1000",
        categoryId,
        id: linkedExpenseItemId,
        merchantId,
        refundedAmount: "100",
        reimbursementAmount: "200",
        transactionAt: "2026-08-01T01:00:00Z",
        transactionRecordId: "00000000-0000-4000-8000-000000009998",
      };
      const incomeLinkRepository: TransactionIncomeLinkRepository = {
        listAllocationsByTargetItemIds: vi.fn().mockResolvedValue([]),
        listByIncomeItemIds: vi.fn().mockResolvedValue([
          {
            incomeItemId,
            refundItem:
              kind === "refund"
                ? { ...linkedItem, refundLinkAmount: amount }
                : null,
            reimbursementItems:
              kind === "reimbursement"
                ? [{ ...linkedItem, reimbursementLinkAmount: amount }]
                : [],
          },
        ]),
      };
      const dependencies = createLinkedDependencies({
        incomeLinkRepository,
        itemOverrides: {
          category_id: incomeCategoryId,
          amount,
          has_refund_link: kind === "refund",
          has_reimbursement_link: kind === "reimbursement",
          is_refund_income: kind === "refund",
          is_reimbursement_income: kind === "reimbursement",
        },
      });
      dependencies.accountQueryService.getTransactionContext.mockResolvedValue(
        transactionContext([
          { id: targetAccountId, currency: "JPY", name: "归档信用卡" },
        ]),
      );
      dependencies.merchantQueryService.findSummariesByIds.mockResolvedValue([
        {
          id: merchantId,
          name: "原支出商家",
          icon_url: "/assets/kura-icons/merchant.png",
        },
      ]);
      const view = await getEditTransactionView(
        dependencies,
        currentLedger,
        transactionRecordId,
      );
      expect(view).toMatchObject({
        initialValues: {
          items: [
            {
              amount,
              businessStatus: { incomeLinkRole: kind },
              [kind === "refund"
                ? "refundCandidate"
                : "reimbursementCandidate"]: {
                accountName: "归档信用卡",
                accountCurrency: "JPY",
                merchantName: "原支出商家",
                merchantId,
                merchantIconUrl: "/assets/kura-icons/merchant.png",
                reimbursementAmount: "200",
              },
            },
          ],
        },
      });
      expect(
        dependencies.merchantQueryService.findSummariesByIds,
      ).toHaveBeenCalledExactlyOnceWith({
        ledgerId,
        merchantIds: [merchantId],
      });
      expect(
        dependencies.accountQueryService.getTransactionContext,
      ).toHaveBeenCalledExactlyOnceWith({
        accountIds: [targetAccountId],
        ledgerId,
        userId,
      });
    },
  );

  it.each([
    ["已报销支出", { special_status: "reimbursed" as const }],
    ["核销结余支出", { special_status: "reimbursement_surplus" as const }],
    ["作为报销对象", { has_reimbursement_link: true }],
    ["作为退款对象", { has_refund_link: true, is_refund_income: false }],
  ])("%s 解冻为可编辑态并携带乐观锁版本", async (_label, itemOverrides) => {
    const view = await getEditTransactionView(
      createLinkedDependencies({ itemOverrides }),
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      canDelete: true,
      editRestriction: null,
      initialValues: {
        items: [{ expectedUpdatedAt: updatedAt }],
      },
    });
  });

  it("报销收入编辑时保留核销超额后的有符号剩余额度", async () => {
    const incomeLinkRepository: TransactionIncomeLinkRepository = {
      listAllocationsByTargetItemIds: vi.fn().mockResolvedValue([]),
      listByIncomeItemIds: vi.fn().mockResolvedValue([
        {
          incomeItemId,
          refundItem: null,
          reimbursementItems: [
            {
              accountId,
              amount: "1000",
              categoryId,
              id: linkedExpenseItemId,
              refundedAmount: "100",
              reimbursementAmount: "1600",
              reimbursementLinkAmount: "400",
              transactionAt: "2026-08-01T01:00:00.000Z",
              transactionRecordId: "00000000-0000-4000-8000-000000009998",
            },
          ],
        },
      ]),
    };

    const view = await getEditTransactionView(
      createLinkedDependencies({
        incomeLinkRepository,
        itemOverrides: {
          balance_delta: "1000",
          business_net_amount: "600",
          category_id: incomeCategoryId,
          has_reimbursement_link: true,
          is_reimbursement_income: true,
        },
      }),
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      canDelete: true,
      editRestriction: null,
      initialValues: {
        items: [
          {
            businessNetAmount: "600",
            businessStatus: {
              incomeLinkRole: "reimbursement",
              offsetComposition: {
                refundAmount: "0",
                reimbursementAmount: "0",
              },
              settlementStatus: null,
            },
            reimbursementCandidate: {
              id: linkedExpenseItemId,
              remainingRefundableAmount: "-700",
            },
          },
        ],
      },
    });
  });

  it("退款收入编辑时按退款和报销组合口径回填退款对象", async () => {
    const incomeLinkRepository: TransactionIncomeLinkRepository = {
      listAllocationsByTargetItemIds: vi.fn().mockResolvedValue([]),
      listByIncomeItemIds: vi.fn().mockResolvedValue([
        {
          incomeItemId,
          refundItem: {
            accountId,
            amount: "0.3",
            categoryId,
            id: linkedExpenseItemId,
            refundedAmount: "0.2",
            reimbursementAmount: "0.05",
            transactionAt: "2026-08-01T01:00:00.000Z",
            transactionRecordId: "00000000-0000-4000-8000-000000009998",
            refundLinkAmount: "0.1",
          },
          reimbursementItems: [],
        },
      ]),
    };

    const view = await getEditTransactionView(
      createLinkedDependencies({
        incomeLinkRepository,
        itemOverrides: {
          balance_delta: "1000",
          business_net_amount: "0",
          category_id: incomeCategoryId,
          has_refund_link: true,
          is_refund_income: true,
        },
      }),
      currentLedger,
      transactionRecordId,
    );

    expect(view).toMatchObject({
      canDelete: true,
      editRestriction: null,
      initialValues: {
        items: [
          {
            businessNetAmount: "0",
            businessStatus: {
              incomeLinkRole: "refund",
              offsetComposition: {
                refundAmount: "0",
                reimbursementAmount: "0",
              },
              settlementStatus: null,
            },
            refundCandidate: {
              id: linkedExpenseItemId,
              remainingRefundableAmount: "0.05",
            },
          },
        ],
      },
    });
  });
});

async function getArchivedBalanceAdjustmentView(createdBy: string) {
  const repository = createRepository({
    findActiveRecord: vi.fn().mockResolvedValue({
      id: transactionRecordId,
      type: "balance_adjustment",
      created_by: createdBy,
      transaction_at: "2026-09-14T00:00:00Z",
      note: "盘点",
    }),
    listItems: vi.fn().mockResolvedValue([
      {
        account_id: accountId,
        category_id: null,
        amount: "2500",
        balance_delta: "-2500",
      },
    ]),
  });
  const dependencies = createDependencies(repository);
  dependencies.accountQueryService.listTransactionOptions.mockResolvedValue([]);
  dependencies.accountQueryService.getTransactionContext.mockResolvedValue(
    transactionContext([{ id: accountId, name: "归档现金", currency: "JPY" }]),
  );
  return getEditTransactionView(
    dependencies,
    currentLedger,
    transactionRecordId,
  );
}

it("归档账户余额调整仍可编辑时间备注并展示原账户", async () => {
  const view = await getArchivedBalanceAdjustmentView(userId);
  expect(view).toMatchObject({
    canDelete: true,
    editRestriction: null,
    initialValues: {
      type: "balance_adjustment",
      accountArchived: true,
      signedDelta: "-2500",
      accountName: "归档现金",
    },
  });
});

it("他人创建的余额调整返回只读详情，且不能删除", async () => {
  const view = await getArchivedBalanceAdjustmentView(otherUserId);
  expect(view).toMatchObject({
    canDelete: false,
    editRestriction: "permission",
    initialValues: { type: "balance_adjustment", signedDelta: "-2500" },
  });
});
