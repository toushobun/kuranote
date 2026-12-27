// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createSupabaseTransactionRepository } from "internal/transaction/repository/transactionRepository";
import {
  transactionAccessErrorMessages,
  transactionErrorCodes,
  transactionLoadErrorMessages,
  transactionWriteErrorMessages,
} from "internal/transaction/errors";
import { appErrorToResponseBody } from "internal/shared/http/errorResponse";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  NotFoundError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
describe("TransactionRepository", () => {
  const ledgerId = "00000000-0000-4000-8000-000000000032";
  const userId = "00000000-0000-4000-8000-000000000031";
  const transactionRecordId = "00000000-0000-4000-8000-000000009999";
  const accountId = "00000000-0000-4000-8000-000000000045";
  const targetAccountId = "00000000-0000-4000-8000-000000000046";
  const categoryId = "00000000-0000-4000-8000-000000005072";
  const transactionItemId = "00000000-0000-4000-8000-000000000201";
  const merchantId = "00000000-0000-4000-8000-000000001001";
  type QueryResult = {
    data: unknown;
    error: unknown | null;
  };
  function createQuery(result: QueryResult = { data: [], error: null }) {
    const query = {
      eq: vi.fn(),
      gte: vi.fn(),
      in: vi.fn(),
      is: vi.fn(),
      lt: vi.fn(),
      maybeSingle: vi.fn().mockResolvedValue(result),
      order: vi.fn(),
      range: vi.fn(),
      select: vi.fn(),
      then: (
        resolve: (value: QueryResult) => unknown,
        reject?: (reason: unknown) => unknown,
      ) => Promise.resolve(result).then(resolve, reject),
    };
    query.eq.mockReturnValue(query);
    query.gte.mockReturnValue(query);
    query.in.mockReturnValue(query);
    query.is.mockReturnValue(query);
    query.lt.mockReturnValue(query);
    query.order.mockReturnValue(query);
    query.range.mockReturnValue(query);
    query.select.mockReturnValue(query);
    return query;
  }
  function createRepository({
    queries = {},
    rpc = vi.fn().mockResolvedValue({ data: null, error: null }),
  }: {
    queries?: Record<string, ReturnType<typeof createQuery>>;
    rpc?: ReturnType<typeof vi.fn>;
  } = {}) {
    const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
    const defaultQuery = createQuery();
    const from = vi.fn((table: string) => queries[table] ?? defaultQuery);
    const repository = createSupabaseTransactionRepository(
      { from, rpc } as never,
      logger,
    );
    return { defaultQuery, from, logger, repository, rpc };
  }
  it.each(["refund", "reimbursement"] as const)(
    "数据库分页传递关联类型 %s、排序条件和已结清状态",
    async (linkKind) => {
      const entries = [
        {
          recordId: transactionRecordId,
          itemId: transactionItemId,
        },
      ];
      const rpc = vi.fn().mockResolvedValue({
        data: { entries, nextOffset: 20, settledCount: 3, totalCount: 42 },
        error: null,
      });
      const { repository } = createRepository({ rpc });
      const result = await repository.loadFilteredPage({
        ledgerId,
        scope: "candidates",
        linkKind,
        query: "咖啡",
        merchantPriorityId: merchantId,
        historyMerchantId: merchantId,
        settled: true,
        offset: 20,
      });
      expect(result).toEqual({
        entries,
        nextOffset: 20,
        settledCount: 3,
        totalCount: 42,
      });
      expect(rpc).toHaveBeenCalledWith("load_filtered_transaction_page", {
        p_ledger_id: ledgerId,
        p_scope: "candidates",
        p_link_kind: linkKind,
        p_month: null,
        p_query: "咖啡",
        p_merchant_priority_id: merchantId,
        p_history_merchant_id: merchantId,

        p_special_statuses: null,
        p_settled: true,
        p_offset: 20,
        p_limit: 20,
      });
    },
  );

  it("明细搜索按月份读取时传递该月第一天（#1275）", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: { entries: [], nextOffset: null, settledCount: 0, totalCount: 0 },
      error: null,
    });
    const { repository } = createRepository({ rpc });
    await repository.loadFilteredPage({
      ledgerId,
      month: "2026-08",
      offset: 0,
      query: "咖啡",
      scope: "records",
    });
    expect(rpc).toHaveBeenCalledWith(
      "load_filtered_transaction_page",
      expect.objectContaining({
        p_month: "2026-08-01",
        p_query: "咖啡",
        p_scope: "records",
      }),
    );
  });

  it("候选第一页校验并透传三层分组笔数", async () => {
    const counts = { history: 2, sameMerchant: 3, other: 5, partial: 0 };
    const { repository } = createRepository({
      rpc: vi.fn().mockResolvedValue({
        data: {
          entries: [],
          nextOffset: null,
          settledCount: 1,
          totalCount: 11,
          groupCounts: counts,
        },
        error: null,
      }),
    });
    await expect(
      repository.loadFilteredPage({
        ledgerId,
        scope: "candidates",
        linkKind: "refund",
        query: "",
        offset: 0,
      }),
    ).resolves.toMatchObject({ groupCounts: counts });
  });

  it("按记录 ID 列表仅读取当前页记录", async () => {
    const query = createQuery();
    const { repository } = createRepository({
      queries: { transaction_record: query },
    });
    await repository.listRecords({
      ledgerId,
      recordIds: [transactionRecordId],
      recordType: "all",
    });
    expect(query.in).toHaveBeenCalledWith("id", [transactionRecordId]);
    expect(query.eq).toHaveBeenCalledWith("ledger_id", ledgerId);
  });

  it("导出明细的内部分页保留账本限制及稳定排序", async () => {
    const query = createQuery();
    const { repository } = createRepository({
      queries: { transaction_item_with_refund_and_manual_settlement: query },
    });
    await repository.listItems(ledgerId, [transactionRecordId], {
      offset: 500,
      limit: 500,
    });
    expect(query.eq).toHaveBeenCalledWith("ledger_id", ledgerId);
    expect(query.in).toHaveBeenCalledWith("transaction_record_id", [
      transactionRecordId,
    ]);
    expect(query.range).toHaveBeenCalledWith(500, 999);
    expect(query.order).toHaveBeenCalledWith("id", { ascending: true });
  });
  it.each([
    [
      "isMultiAccountPaymentEnabled",
      "multi_account_payment_enabled",
      "transaction_multi_account_payment_setting_load_failed",
    ],
    [
      "isSpecialStatusEnabled",
      "transaction_item_special_status_enabled",
      "transaction_special_status_setting_load_failed",
    ],
  ] as const)("%s 读取账本的 %s 开关", async (method, column, errorCode) => {
    const query = createQuery({ data: { [column]: true }, error: null });
    const { repository } = createRepository({ queries: { ledger: query } });

    await expect(repository[method](ledgerId)).resolves.toBe(true);
    expect(query.select).toHaveBeenCalledWith(column);
    expect(query.eq).toHaveBeenCalledWith("id", ledgerId);

    const missingQuery = createQuery({ data: null, error: null });
    const { repository: missingRepository } = createRepository({
      queries: { ledger: missingQuery },
    });
    await expect(missingRepository[method](ledgerId)).resolves.toBe(false);

    const failedQuery = createQuery({
      data: null,
      error: { code: "XX000", message: "private" },
    });
    const { logger, repository: failedRepository } = createRepository({
      queries: { ledger: failedQuery },
    });
    await expect(failedRepository[method](ledgerId)).rejects.toMatchObject({
      code: errorCode,
    });
    expect(logger.error).toHaveBeenCalledOnce();
  });
  const normalInput = {
    items: [{ amount: 1200, categoryId }],
    ledgerId,
    merchantId,
    note: null,
    payments: [{ accountId, amount: null }],
    transactionAt: "2026-06-04T01:00:00.000Z",
    type: "expense" as const,
  };
  const transferInput = {
    accountId,
    ledgerId,
    note: "转账",
    transactionAt: "2026-06-04T01:00:00.000Z",
    transferAmount: 1200,
    transferTargetAccountId: targetAccountId,
  };
  it("余额调整仅提交时间备注到原子更新 RPC", async () => {
    const { repository, rpc } = createRepository();
    await repository.updateBalanceAdjustment({
      ledgerId,
      transactionRecordId,
      transactionAt: "2026-09-14T00:00:00.000Z",
      note: "盘点",
    });
    expect(rpc).toHaveBeenCalledExactlyOnceWith(
      "update_balance_adjustment_transaction",
      {
        p_ledger_id: ledgerId,
        p_transaction_record_id: transactionRecordId,
        p_transaction_at: "2026-09-14T00:00:00.000Z",
        p_note: "盘点",
      },
    );
  });
  it("数据库归档竞争转成安全校验错误", async () => {
    const { repository } = createRepository({
      rpc: vi.fn().mockResolvedValue({
        error: {
          code: "22023",
          details: "balance_adjustment_account_archived",
          message: "private database details",
        },
      }),
    });
    await expect(
      repository.void(ledgerId, transactionRecordId),
    ).rejects.toMatchObject({
      name: "ValidationError",
      message: "该账户已删除，无法撤销余额调整",
    });
  });
  describe("创建余额变更", () => {
    const adjustmentInput = {
      accountId,
      ledgerId,
      note: null,
      signedDelta: -20,
      transactionAt: "2026-06-04T01:00:00.000Z",
    };
    it("提交带符号差值到原子 RPC", async () => {
      const { repository, rpc } = createRepository();
      await repository.createBalanceAdjustment(adjustmentInput);
      expect(rpc).toHaveBeenCalledExactlyOnceWith(
        "create_balance_adjustment_transaction",
        {
          p_ledger_id: ledgerId,
          p_account_id: accountId,
          p_signed_delta: -20,
          p_transaction_at: "2026-06-04T01:00:00.000Z",
          p_note: null,
        },
      );
    });
    it.each([
      [
        "balance_adjustment_account_archived",
        "该账户已删除，无法导入余额变更。",
      ],
      [
        "amount_invalid",
        "余额变更金额必须非零、绝对值小于 1 万亿且最多两位小数。",
      ],
    ])(
      "数据库 %s 转成安全校验错误且不泄露原始信息",
      async (details, message) => {
        const { repository } = createRepository({
          rpc: vi.fn().mockResolvedValue({
            error: {
              code: "22023",
              details,
              message: "private database details",
            },
          }),
        });
        await expect(
          repository.createBalanceAdjustment(adjustmentInput),
        ).rejects.toMatchObject({ name: "ValidationError", message });
      },
    );
    it("其他数据库失败转成仓储错误", async () => {
      const { repository } = createRepository({
        rpc: vi.fn().mockResolvedValue({
          error: { code: "XX000", details: "boom", message: "private" },
        }),
      });
      await expect(
        repository.createBalanceAdjustment(adjustmentInput),
      ).rejects.toBeInstanceOf(RepositoryError);
    });
  });
  it("普通交易创建继续调用原子 RPC", async () => {
    const { repository, rpc } = createRepository();
    await repository.createNormal(normalInput);
    expect(rpc).toHaveBeenCalledWith("create_transaction", {
      p_attachment_ids: [],
      p_payments: [{ accountId }],
      p_items: [
        {
          ...normalInput.items[0],
          id: null,
          note: null,
          specialStatus: null,
        },
      ],
      p_ledger_id: ledgerId,
      p_merchant_id: merchantId,
      p_note: null,
      p_transaction_at: normalInput.transactionAt,
      p_type: "expense",
    });
  });
  it("多账户付款明细透传金额到原子 RPC", async () => {
    const secondPaymentAccountId = "00000000-0000-4000-8000-000000000047";
    const { repository, rpc } = createRepository();
    await repository.createNormal({
      ...normalInput,
      payments: [
        { accountId, amount: "500" },
        { accountId: secondPaymentAccountId, amount: "700" },
      ],
    });
    expect(rpc).toHaveBeenCalledWith(
      "create_transaction",
      expect.objectContaining({
        p_payments: [
          { accountId, amount: "500" },
          { accountId: secondPaymentAccountId, amount: "700" },
        ],
      }),
    );
  });
  it("退款收入将单一目标明细传给原子 RPC", async () => {
    const { repository, rpc } = createRepository();
    const refundedItemId = "00000000-0000-4000-8000-000000005073";

    await repository.createNormal({
      ...normalInput,
      items: [{ ...normalInput.items[0], refundedItemId }],
      type: "income",
    });

    expect(rpc).toHaveBeenCalledWith(
      "create_transaction",
      expect.objectContaining({
        p_items: [
          expect.objectContaining({
            refundedItemId,
          }),
        ],
      }),
    );
  });

  it("报销收入将单一目标明细传给原子 RPC", async () => {
    const { repository, rpc } = createRepository();
    const reimbursementItemId = "00000000-0000-4000-8000-000000005073";

    await repository.createNormal({
      ...normalInput,
      items: [{ ...normalInput.items[0], reimbursementItemId }],
      type: "income",
    });

    expect(rpc).toHaveBeenCalledWith(
      "create_transaction",
      expect.objectContaining({
        p_items: [
          expect.objectContaining({
            reimbursementItemId,
          }),
        ],
      }),
    );
  });

  it("转账创建映射原子 RPC 参数", async () => {
    const { repository, rpc } = createRepository();
    await repository.createTransfer(transferInput);
    expect(rpc).toHaveBeenCalledWith("create_transfer_transaction", {
      p_amount: 1200,
      p_fee_amount: null,
      p_to_amount: null,
      p_from_account_id: accountId,
      p_ledger_id: ledgerId,
      p_note: "转账",
      p_to_account_id: targetAccountId,
      p_transaction_at: transferInput.transactionAt,
    });
  });
  it("退款收入更新将单一目标明细传给更新 RPC", async () => {
    const { repository, rpc } = createRepository();
    const refundedItemId = "00000000-0000-4000-8000-000000005073";

    await repository.updateNormal({
      ...normalInput,
      items: [{ ...normalInput.items[0], refundedItemId }],
      transactionRecordId,
      type: "income",
    });

    expect(rpc).toHaveBeenCalledWith(
      "update_transaction",
      expect.objectContaining({
        p_items: [
          expect.objectContaining({
            refundedItemId,
          }),
        ],
      }),
    );
  });

  it("普通交易和转账更新映射各自 RPC 参数", async () => {
    const { repository, rpc } = createRepository();
    await repository.updateNormal({
      ...normalInput,
      items: [{ ...normalInput.items[0], id: transactionItemId }],
      transactionRecordId,
    });
    await repository.updateTransfer({
      ...transferInput,
      transactionRecordId,
    });
    expect(rpc).toHaveBeenNthCalledWith(
      1,
      "update_transaction",
      expect.objectContaining({
        p_payments: [{ accountId }],
        p_items: [
          {
            ...normalInput.items[0],
            id: transactionItemId,
            note: null,
            specialStatus: null,
          },
        ],
        p_ledger_id: ledgerId,
        p_transaction_record_id: transactionRecordId,
        p_type: "expense",
      }),
    );
    expect(rpc).toHaveBeenNthCalledWith(2, "update_transfer_transaction", {
      p_amount: 1200,
      p_fee_amount: null,
      p_to_amount: null,
      p_from_account_id: accountId,
      p_ledger_id: ledgerId,
      p_note: "转账",
      p_to_account_id: targetAccountId,
      p_transaction_at: transferInput.transactionAt,
      p_transaction_record_id: transactionRecordId,
    });
  });
  it("作废交易映射账本和交易 ID", async () => {
    const { repository, rpc } = createRepository();
    await repository.void(ledgerId, transactionRecordId);
    expect(rpc).toHaveBeenCalledWith("void_transaction", {
      p_ledger_id: ledgerId,
      p_transaction_record_id: transactionRecordId,
    });
  });
  it("分组摘要完整映射筛选和分页参数", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [
        {
          balance: "800",
          expense: "200",
          group_id: merchantId,
          group_key: merchantId,
          group_label: "便利店",
          income: "1000",
          latest_transaction_at: normalInput.transactionAt,
          transaction_count: 2,
        },
      ],
      error: null,
    });
    const { repository } = createRepository({ rpc });
    const result = await repository.loadGroupSummaries({
      accountId,
      categoryId,
      dateEnd: "2026-07-01T00:00:00.000Z",
      dateStart: "2026-06-01T00:00:00.000Z",
      groupBy: "merchant",
      holderId: "none",
      ledgerId,
      limit: 20,
      memberId: userId,
      merchantId,
      offset: 20,
      parentCategoryId: categoryId,
      query: "咖啡",
      recordType: "expense",
    });
    expect(result).toHaveLength(1);
    expect(rpc).toHaveBeenCalledWith(
      "load_transaction_group_summaries_with_special_status",
      {
        p_account_id: accountId,
        p_category_id: categoryId,
        p_date_end: "2026-07-01T00:00:00.000Z",
        p_date_start: "2026-06-01T00:00:00.000Z",
        p_group_by: "merchant",
        p_holder_id: "none",
        p_ledger_id: ledgerId,
        p_limit: 20,
        p_member_id: userId,
        p_merchant_id: merchantId,
        p_offset: 20,
        p_parent_category_id: categoryId,
        p_query: "咖啡",
        p_record_type: "expense",
        p_special_statuses: undefined,
      },
    );
  });
  it("交易列表应用日期、类型、成员、商户筛选和分页", async () => {
    const record = {
      created_at: normalInput.transactionAt,
      created_by: userId,
      id: transactionRecordId,
      merchant_id: merchantId,
      note: null,
      transaction_at: normalInput.transactionAt,
      type: "normal",
    };
    const query = createQuery({ data: [record], error: null });
    const { repository } = createRepository({
      queries: { transaction_record: query },
    });
    const result = await repository.listRecords({
      dateEnd: "2026-07-01T00:00:00.000Z",
      dateStart: "2026-06-01T00:00:00.000Z",
      ledgerId,
      limit: 20,
      memberId: userId,
      merchantId,
      offset: 20,
      recordType: "expense",
    });
    expect(result).toEqual([record]);
    expect(query.gte).toHaveBeenCalledWith(
      "transaction_at",
      "2026-06-01T00:00:00.000Z",
    );
    expect(query.lt).toHaveBeenCalledWith(
      "transaction_at",
      "2026-07-01T00:00:00.000Z",
    );
    expect(query.in).toHaveBeenCalledWith("type", ["normal", "transfer"]);
    expect(query.eq).toHaveBeenCalledWith("merchant_id", merchantId);
    expect(query.eq).toHaveBeenCalledWith("created_by", userId);
    expect(query.range).toHaveBeenCalledWith(20, 39);
  });
  it("交易列表对未知商户和成员分组使用空值筛选", async () => {
    const merchantQuery = createQuery();
    const memberQuery = createQuery();
    const from = vi
      .fn()
      .mockReturnValueOnce(merchantQuery)
      .mockReturnValueOnce(memberQuery);
    const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
    const repository = createSupabaseTransactionRepository(
      { from, rpc: vi.fn() } as never,
      logger,
    );
    await repository.listRecords({
      groupKeyPushDown: { groupBy: "merchant", groupKey: "unknown" },
      ledgerId,
      recordType: "all",
    });
    await repository.listRecords({
      groupKeyPushDown: { groupBy: "member", groupKey: "unknown" },
      ledgerId,
      recordType: "all",
    });
    expect(merchantQuery.is).toHaveBeenCalledWith("merchant_id", null);
    expect(memberQuery.is).toHaveBeenCalledWith("created_by", null);
  });
  it("读取交易关联数据时限定账本并去重 ID", async () => {
    const memberQuery = createQuery({
      data: [{ user_id: userId }],
      error: null,
    });
    const itemQuery = createQuery({
      data: [
        {
          amount: 7930,
          balance_delta: -7930,
          refunded_amount: 120,
          reimbursement_amount: 80,
          transaction_record_id: transactionRecordId,
        },
      ],
      error: null,
    });
    const { repository } = createRepository({
      queries: {
        ledger_member: memberQuery,
        transaction_item_with_refund_and_manual_settlement: itemQuery,
      },
    });
    await expect(repository.listActiveMemberIds(ledgerId)).resolves.toEqual([
      userId,
    ]);
    await expect(
      repository.listItems(ledgerId, [
        transactionRecordId,
        transactionRecordId,
      ]),
    ).resolves.toEqual([
      {
        amount: "7930",
        balance_delta: "-7930",
        refunded_amount: "120",
        reimbursement_amount: "80",
        transaction_record_id: transactionRecordId,
      },
    ]);
    expect(itemQuery.select).toHaveBeenCalledWith(
      "id, transaction_record_id, account_id, category_id, amount, business_net_amount, balance_delta, note, special_status, manually_settled, refunded_amount, reimbursement_amount, remaining_offset_amount, is_settled, is_refund_income, is_reimbursement_income, has_refund_link, has_reimbursement_link, updated_at",
    );
    expect(itemQuery.in).toHaveBeenCalledWith("transaction_record_id", [
      transactionRecordId,
    ]);
  });
  it("记录 id 很多时交易明细按块查询，避免请求 URL 过长", async () => {
    const recordIds = Array.from(
      { length: 250 },
      (_, index) => `record-${index}`,
    );
    const itemQuery = createQuery({ data: [], error: null });
    const { repository } = createRepository({
      queries: {
        transaction_item_with_refund_and_manual_settlement: itemQuery,
      },
    });

    await repository.listItems(ledgerId, recordIds);

    const chunkSizes = vi
      .mocked(itemQuery.in)
      .mock.calls.map(([, ids]) => (ids as string[]).length);
    expect(chunkSizes).toEqual([100, 100, 50]);
  });
  it("交易明细查询失败时记录日志并抛出安全仓储错误", async () => {
    const itemQuery = createQuery({
      data: null,
      error: { code: "database_failure", message: "raw database details" },
    });
    const { logger, repository } = createRepository({
      queries: {
        transaction_item_with_refund_and_manual_settlement: itemQuery,
      },
    });

    await expect(
      repository.listItems(ledgerId, [transactionRecordId]),
    ).rejects.toMatchObject({
      code: "transaction_items_load_failed",
      message: transactionLoadErrorMessages.itemsLoadFailed,
      name: RepositoryError.name,
    });
    expect(logger.error).toHaveBeenCalledWith(
      "[transaction] failed to load transaction items",
      { databaseCode: "database_failure", ledgerId },
    );
  });
  it("付款明细按 sort_order 读取并转换金额为字符串", async () => {
    const paymentQuery = createQuery({
      data: [
        {
          account_id: accountId,
          amount: 500,
          balance_delta: -500,
          sort_order: 0,
          transaction_record_id: transactionRecordId,
        },
      ],
      error: null,
    });
    const { repository } = createRepository({
      queries: { transaction_payment: paymentQuery },
    });
    await expect(
      repository.listPayments(ledgerId, [transactionRecordId]),
    ).resolves.toEqual([
      {
        account_id: accountId,
        amount: "500",
        balance_delta: "-500",
        sort_order: 0,
        transaction_record_id: transactionRecordId,
      },
    ]);
    expect(paymentQuery.select).toHaveBeenCalledWith(
      "transaction_record_id, account_id, amount, balance_delta, sort_order",
    );
    expect(paymentQuery.eq).toHaveBeenCalledWith("ledger_id", ledgerId);
    expect(paymentQuery.order).toHaveBeenCalledWith("sort_order", {
      ascending: true,
    });
  });
  it("付款明细记录 id 很多时按块查询", async () => {
    const recordIds = Array.from(
      { length: 250 },
      (_, index) => `record-${index}`,
    );
    const paymentQuery = createQuery({ data: [], error: null });
    const { repository } = createRepository({
      queries: { transaction_payment: paymentQuery },
    });
    await repository.listPayments(ledgerId, recordIds);
    const chunkSizes = vi
      .mocked(paymentQuery.in)
      .mock.calls.map(([, ids]) => (ids as string[]).length);
    expect(chunkSizes).toEqual([100, 100, 50]);
  });
  it("付款明细查询失败时记录日志并抛出安全仓储错误", async () => {
    const paymentQuery = createQuery({
      data: null,
      error: { code: "database_failure", message: "raw database details" },
    });
    const { logger, repository } = createRepository({
      queries: { transaction_payment: paymentQuery },
    });
    await expect(
      repository.listPayments(ledgerId, [transactionRecordId]),
    ).rejects.toMatchObject({
      code: "transaction_payments_load_failed",
      message: transactionLoadErrorMessages.paymentsLoadFailed,
      name: RepositoryError.name,
    });
    expect(logger.error).toHaveBeenCalledWith(
      "[transaction] failed to load transaction payments",
      { databaseCode: "database_failure", ledgerId },
    );
  });
  it("空关联 ID 不发起付款明细查询", async () => {
    const { from, repository } = createRepository();
    await expect(repository.listPayments(ledgerId, [])).resolves.toEqual([]);
    expect(from).not.toHaveBeenCalled();
  });
  it("合并用户资料和账本成员显示设置", async () => {
    const userQuery = createQuery({
      data: [{ display_name: "系统昵称", id: userId }],
      error: null,
    });
    const settingQuery = createQuery({
      data: [
        {
          display_color: "jade",
          display_name: "账本昵称",
          user_id: userId,
        },
      ],
      error: null,
    });
    const { repository } = createRepository({
      queries: {
        app_user: userQuery,
        ledger_member_display_setting: settingQuery,
      },
    });
    await expect(
      repository.findUserSummaries(ledgerId, [userId, userId]),
    ).resolves.toEqual([
      {
        display_color: "jade",
        display_name: "账本昵称",
        id: userId,
      },
    ]);
    expect(userQuery.in).toHaveBeenCalledWith("id", [userId]);
    expect(settingQuery.eq).toHaveBeenCalledWith("ledger_id", ledgerId);
  });
  it("空关联 ID 不发起数据库查询", async () => {
    const { from, repository } = createRepository();
    await expect(repository.findUserSummaries(ledgerId, [])).resolves.toEqual(
      [],
    );
    await expect(repository.listItems(ledgerId, [])).resolves.toEqual([]);
    expect(from).not.toHaveBeenCalled();
  });
  it("RPC 权限错误只转换为安全应用错误", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { details: "permission_denied", message: "database details" },
    });
    const { logger, repository } = createRepository({ rpc });
    await expect(
      repository.void(ledgerId, transactionRecordId),
    ).rejects.toMatchObject({
      code: "permission_denied",
      message: transactionAccessErrorMessages.permissionDenied,
    });
    expect(logger.error).toHaveBeenCalledOnce();
  });
  it.each([
    {
      expectedCode: transactionErrorCodes.reimbursementLinkInvalid,
      rpcCode: "reimbursement_item_invalid",
    },
    {
      expectedCode: transactionErrorCodes.reimbursementLinkInvalid,
      rpcCode: "reimbursement_income_invalid",
    },
    {
      expectedCode: transactionErrorCodes.updateInvalid,
      rpcCode: "linked_transaction_edit_forbidden",
    },
  ] as const)(
    "RPC 业务错误 $rpcCode 映射为 409 冲突",
    async ({ expectedCode, rpcCode }) => {
      const rpc = vi.fn().mockResolvedValue({
        data: null,
        error: {
          code: "P0001",
          details: rpcCode,
          message: "database details",
        },
      });
      const { repository } = createRepository({ rpc });
      try {
        await repository.createNormal(normalInput);
        throw new Error("预期抛出 ConflictError");
      } catch (error) {
        expect(error).toBeInstanceOf(ConflictError);
        expect(error).toMatchObject({
          code: expectedCode,
          name: ConflictError.name,
        });
        if (!(error instanceof ConflictError)) throw error;
        expect(appErrorToResponseBody(error)).toMatchObject({
          body: { error: { status: 409 } },
          status: 409,
        });
      }
    },
  );

  it("查询错误转换为安全应用错误", async () => {
    const query = createQuery({
      data: null,
      error: { code: "db_error", message: "database details" },
    });
    const { logger, repository } = createRepository({
      queries: { transaction_record: query },
    });
    await expect(
      repository.listRecords({ ledgerId, recordType: "all" }),
    ).rejects.toMatchObject({
      code: "transaction_records_load_failed",
      message: transactionLoadErrorMessages.recordsLoadFailed,
    });
    expect(logger.error).toHaveBeenCalledOnce();
  });
  it("权限读取限定账本、有效状态与交易 ID", async () => {
    const record = {
      created_at: normalInput.transactionAt,
      created_by: userId,
      id: transactionRecordId,
      merchant_id: null,
      note: null,
      transaction_at: normalInput.transactionAt,
      type: "normal",
    };
    const query = createQuery({ data: record, error: null });
    const { repository } = createRepository({
      queries: { transaction_record: query },
    });
    await expect(
      repository.findActiveRecord(ledgerId, transactionRecordId),
    ).resolves.toMatchObject({ id: transactionRecordId, type: "normal" });
    expect(query.eq).toHaveBeenCalledWith("id", transactionRecordId);
    expect(query.eq).toHaveBeenCalledWith("ledger_id", ledgerId);
    expect(query.eq).toHaveBeenCalledWith("status", "active");
  });
  describe("findImportSource", () => {
    it("返回导入记录的来源，限定账本与记录 ID", async () => {
      const query = createQuery({ data: { source: "suishouji" }, error: null });
      const { repository } = createRepository({
        queries: { transaction_record_import_source: query },
      });
      await expect(
        repository.findImportSource(ledgerId, transactionRecordId),
      ).resolves.toBe("suishouji");
      expect(query.eq).toHaveBeenCalledWith(
        "transaction_record_id",
        transactionRecordId,
      );
      expect(query.eq).toHaveBeenCalledWith("ledger_id", ledgerId);
    });
    it("亲手记的记录返回 null", async () => {
      const { repository } = createRepository({
        queries: {
          transaction_record_import_source: createQuery({
            data: null,
            error: null,
          }),
        },
      });
      await expect(
        repository.findImportSource(ledgerId, transactionRecordId),
      ).resolves.toBeNull();
    });
    it("读取失败时转换为安全应用错误", async () => {
      const { repository } = createRepository({
        queries: {
          transaction_record_import_source: createQuery({
            data: null,
            error: { code: "database_failure" },
          }),
        },
      });
      await expect(
        repository.findImportSource(ledgerId, transactionRecordId),
      ).rejects.toMatchObject({ name: RepositoryError.name });
    });
  });
});
describe("TransactionDashboardRepository", () => {
  const ledgerId = "00000000-0000-4000-8000-000000000032";
  const recordId = "00000000-0000-4000-8000-000000009001";
  const categoryId = "00000000-0000-4000-8000-000000005072";
  const dashboardMonthInput = {
    dateEnd: "2026-07-01T00:00:00.000Z",
    dateStart: "2026-06-01T00:00:00.000Z",
    ledgerId,
  };
  type QueryResult = {
    data: unknown;
    error: unknown | null;
  };
  function createQuery(result: QueryResult = { data: [], error: null }) {
    const query = {
      eq: vi.fn(),
      gte: vi.fn(),
      in: vi.fn(),
      lt: vi.fn(),
      order: vi.fn(),
      range: vi.fn(),
      select: vi.fn(),
      then: (
        resolve: (value: QueryResult) => unknown,
        reject?: (reason: unknown) => unknown,
      ) => Promise.resolve(result).then(resolve, reject),
    };
    query.eq.mockReturnValue(query);
    query.gte.mockReturnValue(query);
    query.in.mockReturnValue(query);
    query.lt.mockReturnValue(query);
    query.order.mockReturnValue(query);
    query.range.mockReturnValue(query);
    query.select.mockReturnValue(query);
    return query;
  }
  type DashboardErrorCase = {
    expectedLog: string;
    queries: Record<string, ReturnType<typeof createQuery>>;
    stage: string;
  };
  function createRepository(
    queries: Record<string, ReturnType<typeof createQuery>>,
  ) {
    const from = vi.fn((table: string) => queries[table] ?? createQuery());
    const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
    const repository = createSupabaseTransactionRepository(
      { from, rpc: vi.fn() } as never,
      logger,
    );
    return { from, logger, repository };
  }
  const dashboardErrorCases: DashboardErrorCase[] = [
    {
      expectedLog: "[transaction] failed to load dashboard month records",
      queries: {
        transaction_record: createQuery({
          data: null,
          error: { code: "record_error", message: "database details" },
        }),
      },
      stage: "记录",
    },
    {
      expectedLog: "[transaction] failed to load dashboard month items",
      queries: {
        transaction_item_with_refund: createQuery({
          data: null,
          error: { code: "item_error", message: "database details" },
        }),
        transaction_record: createQuery({
          data: [{ id: recordId }],
          error: null,
        }),
      },
      stage: "明细",
    },
    {
      expectedLog:
        "[transaction] failed to load dashboard month category types",
      queries: {
        category: createQuery({
          data: null,
          error: { code: "category_error", message: "database details" },
        }),
        transaction_item_with_refund: createQuery({
          data: [
            {
              amount: "1200",
              category_id: categoryId,
              transaction_record_id: recordId,
            },
          ],
          error: null,
        }),
        transaction_record: createQuery({
          data: [{ id: recordId }],
          error: null,
        }),
      },
      stage: "分类",
    },
  ];
  it("本月汇总只读取记录 ID、金额、分类 ID 与分类类型", async () => {
    const recordQuery = createQuery({
      data: [{ id: recordId }],
      error: null,
    });
    const itemQuery = createQuery({
      data: [
        {
          amount: 1200,
          business_net_amount: 1000,
          category_id: categoryId,
          transaction_record_id: recordId,
        },
      ],
      error: null,
    });
    const categoryQuery = createQuery({
      data: [{ id: categoryId, type: "expense" }],
      error: null,
    });
    const { repository } = createRepository({
      category: categoryQuery,
      transaction_item_with_refund: itemQuery,
      transaction_record: recordQuery,
      transaction_record_ledger_rate: createQuery({
        data: [{ record_id: recordId, currency: "JPY", ledger_rate: 1 }],
        error: null,
      }),
    });
    await expect(
      repository.loadDashboardMonthSource(dashboardMonthInput),
    ).resolves.toEqual({
      categories: [{ id: categoryId, type: "expense" }],
      items: [
        {
          amount: "1200",
          business_net_amount: "1000",
          category_id: categoryId,
          transaction_record_id: recordId,
        },
      ],
      records: [{ id: recordId, ledger_rate: 1 }],
    });
    expect(recordQuery.select).toHaveBeenCalledWith("id");
    expect(recordQuery.in).toHaveBeenCalledWith("type", ["normal", "transfer"]);
    expect(recordQuery.gte).toHaveBeenCalledWith(
      "transaction_at",
      dashboardMonthInput.dateStart,
    );
    expect(recordQuery.lt).toHaveBeenCalledWith(
      "transaction_at",
      dashboardMonthInput.dateEnd,
    );
    expect(itemQuery.select).toHaveBeenCalledWith(
      "transaction_record_id, category_id, amount, business_net_amount",
    );
    expect(categoryQuery.select).toHaveBeenCalledWith("id, type");
  });
  it("没有本月记录时不查询明细和分类", async () => {
    const recordQuery = createQuery();
    const { from, repository } = createRepository({
      transaction_record: recordQuery,
    });
    await expect(
      repository.loadDashboardMonthSource(dashboardMonthInput),
    ).resolves.toEqual({ categories: [], items: [], records: [] });
    expect(from).toHaveBeenCalledTimes(1);
  });
  it("明细没有分类时跳过分类查询", async () => {
    const recordQuery = createQuery({
      data: [{ id: recordId }],
      error: null,
    });
    const item = {
      amount: "1200",
      category_id: null,
      transaction_record_id: recordId,
    };
    const itemQuery = createQuery({ data: [item], error: null });
    const { from, repository } = createRepository({
      transaction_item_with_refund: itemQuery,
      transaction_record: recordQuery,
      transaction_record_ledger_rate: createQuery({
        data: [{ record_id: recordId, currency: "JPY", ledger_rate: 1 }],
        error: null,
      }),
    });
    await expect(
      repository.loadDashboardMonthSource(dashboardMonthInput),
    ).resolves.toEqual({
      categories: [],
      items: [item],
      records: [{ id: recordId, ledger_rate: 1 }],
    });
    expect(from).toHaveBeenCalledTimes(3);
    expect(from).not.toHaveBeenCalledWith("category");
  });
  it.each(dashboardErrorCases)(
    "$stage 查询失败时转换为安全应用错误",
    async ({ expectedLog, queries }) => {
      const { logger, repository } = createRepository(queries);
      await expect(
        repository.loadDashboardMonthSource(dashboardMonthInput),
      ).rejects.toMatchObject({
        code: "transaction_dashboard_summary_load_failed",
        message: transactionLoadErrorMessages.dashboardSummaryLoadFailed,
      });
      expect(logger.error).toHaveBeenCalledOnce();
      expect(logger.error).toHaveBeenCalledWith(
        expectedLog,
        expect.objectContaining({ ledgerId }),
      );
    },
  );
  it("normal 记录类型在查询阶段排除转账", async () => {
    const recordQuery = createQuery();
    const { repository } = createRepository({
      transaction_record: recordQuery,
    });
    await repository.listRecords({
      ledgerId,
      limit: 3,
      recordType: "normal",
    });
    expect(recordQuery.eq).toHaveBeenCalledWith("type", "normal");
    expect(recordQuery.range).toHaveBeenCalledWith(0, 2);
  });
});
describe("TransactionRepository \u8D44\u6E90\u8FB9\u754C", () => {
  const migrationPath = path.join(
    process.cwd(),
    "supabase/migrations/20260630020000_drop_transaction_item_stat_type.sql",
  );
  const normalInput = {
    items: [
      {
        amount: 1200,
        categoryId: "00000000-0000-4000-8000-000000005072",
      },
    ],
    ledgerId: "00000000-0000-4000-8000-000000000032",
    merchantId: "00000000-0000-4000-8000-000000001001",
    note: null,
    payments: [
      { accountId: "00000000-0000-4000-8000-000000000045", amount: null },
    ],
    transactionAt: "2026-06-04T01:00:00.000Z",
    type: "expense" as const,
  };
  function readFunctionBody(functionName: string) {
    const sourcePath = functionName.includes("transfer")
      ? path.join(
          process.cwd(),
          "supabase/migrations/20261120010000_cross_currency_transfer.sql",
        )
      : migrationPath;
    const migration = readFileSync(sourcePath, "utf8");
    const startMarker = `create or replace function public.${functionName}(`;
    const start = migration.indexOf(startMarker);
    if (start < 0)
      throw new Error(`${functionName} was not found in migration`);
    const end = migration.indexOf("\n$$;", start);
    if (end < 0) throw new Error(`${functionName} body was not terminated`);
    return migration.slice(start, end);
  }
  function createRepositoryWithRpcError({
    code,
    databaseError,
  }: {
    code: string;
    databaseError: string;
  }) {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: {
        code,
        details: databaseError,
        message: `raw database message: ${databaseError}`,
      },
    });
    const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
    const repository = createSupabaseTransactionRepository(
      { from: vi.fn(), rpc } as never,
      logger,
    );
    return { logger, repository };
  }
  /**
   * Transaction Service 负责认证、成员角色和交易创建者权限。
   * 跨资源归属、归档状态及组合完整性必须由事务型 RPC 在同一数据库事务内复核，
   * 避免在 Service 预查后产生 TOCTOU 窗口，也避免重复数据库往返。
   */
  describe("Transaction RPC 资源边界", () => {
    it.each(["create_transaction", "update_transaction"])(
      "%s 在事务内校验账户、商户和分类归属及归档状态",
      (functionName) => {
        const body = readFunctionBody(functionName);
        expect(body).toContain("a.ledger_id = p_ledger_id");
        expect(body).toContain("a.is_archived = false");
        expect(body).toContain("m.ledger_id = p_ledger_id");
        expect(body).toContain("m.is_archived = false");
        expect(body).toContain("c.ledger_id = p_ledger_id");
        expect(body).toContain("c.is_archived = false");
        expect(body).toContain("c.parent_id is not null");
        expect(body).toContain("c.type in ('expense', 'income')");
        expect(body).toContain("raise exception 'account_invalid'");
        expect(body).toContain("raise exception 'merchant_invalid'");
        expect(body).toContain("raise exception 'category_invalid'");
      },
    );
    it.each(["create_transfer_transaction", "update_transfer_transaction"])(
      "%s 在事务内校验转出与转入账户",
      (functionName) => {
        const body = readFunctionBody(functionName);
        expect(body).toContain("p_from_account_id = p_to_account_id");
        expect(body).toContain("a.ledger_id = p_ledger_id");
        expect(body).toContain("raise exception 'from_account_invalid'");
        expect(body).toContain("raise exception 'to_account_invalid'");
        expect(body).toContain("public.is_valid_transfer_amount");
        expect(body).not.toContain("transfer_currency_invalid");
      },
    );
    it("更新 RPC 将目标交易限定在当前账本且只允许 active 记录", () => {
      const normalBody = readFunctionBody("update_transaction");
      const transferBody = readFunctionBody("update_transfer_transaction");
      for (const body of [normalBody, transferBody]) {
        expect(body).toContain("tr.ledger_id = p_ledger_id");
        expect(body).toContain("tr.status = 'active'");
        expect(body).toContain("raise exception 'transaction_not_found'");
      }
    });
  });
  describe("Transaction Repository RPC 错误边界", () => {
    it.each([
      [
        "account_invalid",
        "account_invalid",
        transactionWriteErrorMessages.accountInvalid,
      ],
      [
        "from_account_invalid",
        "account_invalid",
        transactionWriteErrorMessages.accountInvalid,
      ],
      [
        "to_account_invalid",
        "account_invalid",
        transactionWriteErrorMessages.accountInvalid,
      ],
      [
        "link_exchange_rate_missing",
        transactionErrorCodes.refundLinkInvalid,
        transactionWriteErrorMessages.linkExchangeRateMissing,
      ],
      [
        "income_link_category_invalid",
        "income_link_category_invalid",
        transactionWriteErrorMessages.incomeLinkCategoryInvalid,
      ],
      [
        "income_link_conflict",
        "income_link_conflict",
        transactionWriteErrorMessages.incomeLinkConflict,
      ],
      [
        "income_links_create_only",
        transactionErrorCodes.updateInvalid,
        transactionWriteErrorMessages.incomeLinksCreateOnly,
      ],
      [
        "merchant_invalid",
        "merchant_invalid",
        transactionWriteErrorMessages.merchantInvalid,
      ],
      [
        "category_invalid",
        "category_invalid",
        transactionWriteErrorMessages.categoryInvalid,
      ],
      [
        "payment_account_duplicate",
        transactionErrorCodes.paymentAccountDuplicate,
        transactionWriteErrorMessages.paymentAccountDuplicate,
      ],
      [
        "payment_total_mismatch",
        transactionErrorCodes.paymentTotalMismatch,
        transactionWriteErrorMessages.paymentTotalMismatch,
      ],
      [
        "payment_multi_account_disabled",
        transactionErrorCodes.paymentMultiAccountDisabled,
        transactionWriteErrorMessages.paymentMultiAccountDisabled,
      ],
      [
        "payment_multi_account_not_allowed",
        transactionErrorCodes.paymentMultiAccountNotAllowed,
        transactionWriteErrorMessages.paymentMultiAccountNotAllowed,
      ],
      [
        "payment_currency_mismatch",
        transactionErrorCodes.paymentCurrencyMismatch,
        transactionWriteErrorMessages.paymentCurrencyMismatch,
      ],
      [
        "payment_amount_required",
        transactionErrorCodes.paymentAmountRequired,
        transactionWriteErrorMessages.paymentAmountRequired,
      ],
    ])(
      "数据库参数错误 %s 转换为安全的 ValidationError",
      async (databaseError, expectedCode, expectedMessage) => {
        const { logger, repository } = createRepositoryWithRpcError({
          code: "22023",
          databaseError,
        });
        const error = await repository
          .createNormal(normalInput)
          .catch((value) => Promise.resolve(value));
        expect(error).toBeInstanceOf(ValidationError);
        expect(error).toMatchObject({
          code: expectedCode,
          message: expectedMessage,
        });
        if (!(error instanceof ValidationError)) throw error;
        expect(appErrorToResponseBody(error)).toMatchObject({
          body: { error: { status: 400 } },
          status: 400,
        });
        expect(String(error)).not.toContain("raw database message");
        expect(logger.error).toHaveBeenCalledWith(
          "[transaction] failed to create transaction",
          expect.objectContaining({
            databaseCode: "22023",
            databaseDetails: databaseError,
            databaseMessage: expect.stringContaining(databaseError),
          }),
        );
      },
    );
    it("更新跨币种关联缺失汇率时转换为安全校验错误", async () => {
      const { repository } = createRepositoryWithRpcError({
        code: "22023",
        databaseError: "link_exchange_rate_missing",
      });
      await expect(
        repository.updateNormal({
          ...normalInput,
          transactionRecordId: "00000000-0000-4000-8000-000000009999",
        }),
      ).rejects.toMatchObject({
        name: ValidationError.name,
        code: transactionErrorCodes.refundLinkInvalid,
        message: transactionWriteErrorMessages.linkExchangeRateMissing,
      });
    });
    it.each([
      "reimbursement_amount_mismatch",
      "refunded_item_special_status_conflict",
      "special_status_refund_conflict",
      "refund_amount_exceeded",
    ])("旧规则错误码 %s 不再映射为旧业务语义", async (databaseError) => {
      const { repository } = createRepositoryWithRpcError({
        code: "22023",
        databaseError,
      });
      await expect(repository.createNormal(normalInput)).rejects.toMatchObject({
        code: "transaction_invalid",
        message: transactionWriteErrorMessages.inputInvalid,
      });
    });
    it("存在报销关联时退出报销流程转换为安全的 ConflictError", async () => {
      const { repository } = createRepositoryWithRpcError({
        code: "P0001",
        databaseError: "reimbursement_link_exists",
      });
      const error = await repository
        .createNormal(normalInput)
        .catch((value) => Promise.resolve(value));
      expect(error).toBeInstanceOf(ConflictError);
      expect(error).toMatchObject({
        code: transactionErrorCodes.reimbursementLinkInvalid,
        message: transactionWriteErrorMessages.reimbursementLinkExists,
      });
      if (!(error instanceof ConflictError)) throw error;
      expect(appErrorToResponseBody(error)).toMatchObject({
        body: { error: { status: 409 } },
        status: 409,
      });
    });
    it("退款收入单目标唯一约束冲突（23505）转换为安全的 ConflictError", async () => {
      const { repository } = createRepositoryWithRpcError({
        code: "23505",
        databaseError:
          'duplicate key value violates unique constraint "transaction_item_refund_link_income_unique"',
      });
      const error = await repository
        .createNormal(normalInput)
        .catch((value) => Promise.resolve(value));
      expect(error).toBeInstanceOf(ConflictError);
      expect(error).toMatchObject({
        code: transactionErrorCodes.refundLinkInvalid,
        message: transactionWriteErrorMessages.refundLinkDuplicate,
      });
      if (!(error instanceof ConflictError)) throw error;
      expect(appErrorToResponseBody(error)).toMatchObject({
        body: { error: { status: 409 } },
        status: 409,
      });
      expect(String(error)).not.toContain("transaction_item_refund_link");
    });
    it("退款关联 check 约束冲突（23514）转换为安全的 ValidationError", async () => {
      const { repository } = createRepositoryWithRpcError({
        code: "23514",
        databaseError:
          'new row for relation "transaction_item_refund_link" violates check constraint "transaction_item_refund_link_different_items_check"',
      });
      const error = await repository
        .createNormal(normalInput)
        .catch((value) => Promise.resolve(value));
      expect(error).toBeInstanceOf(ValidationError);
      expect(error).toMatchObject({
        code: transactionErrorCodes.refundLinkInvalid,
        message: transactionWriteErrorMessages.refundLinkConstraintInvalid,
      });
      if (!(error instanceof ValidationError)) throw error;
      expect(appErrorToResponseBody(error)).toMatchObject({
        body: { error: { status: 400 } },
        status: 400,
      });
      expect(String(error)).not.toContain("transaction_item_refund_link");
    });
    it.each([
      ["not_authenticated", "28000", AuthenticationError, "auth_required"],
      ["ledger_forbidden", "42501", AuthorizationError, "permission_denied"],
      ["permission_denied", "42501", AuthorizationError, "permission_denied"],
      [
        "transaction_not_found",
        "22023",
        NotFoundError,
        "transaction_not_found",
      ],
    ])(
      "数据库业务错误 %s 转换为对应应用错误",
      async (databaseError, databaseCode, ErrorType, expectedCode) => {
        const { repository } = createRepositoryWithRpcError({
          code: databaseCode,
          databaseError,
        });
        const error = await repository
          .createNormal(normalInput)
          .catch((value) => Promise.resolve(value));
        expect(error).toBeInstanceOf(ErrorType);
        expect(error).toMatchObject({ code: expectedCode });
        expect(String(error)).not.toContain("raw database message");
      },
    );
    it("未知数据库异常保留为安全的 RepositoryError", async () => {
      const { repository } = createRepositoryWithRpcError({
        code: "XX000",
        databaseError: "unexpected_database_failure",
      });
      const error = await repository
        .createNormal(normalInput)
        .catch((value) => Promise.resolve(value));
      expect(error).toBeInstanceOf(RepositoryError);
      expect(error).toMatchObject({
        code: "create_failed",
        message: transactionAccessErrorMessages.operationFailed,
      });
      expect(String(error)).not.toContain("unexpected_database_failure");
    });
  });
});
