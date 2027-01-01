// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CurrentLedger } from "internal/ledger";
import type { TransactionRecordDbRow } from "internal/db-types";
import { defaultTransactionFilters } from "internal/transaction/entity/transactionGrouping";
import type { TransactionGroupRepository } from "internal/transaction/repository/transactionRepository";
import type { TransactionReadDependencies } from "internal/transaction/service/read/transactionContext";
import type { TransactionGroupLoaderContext } from "internal/transaction/util/grouping/types";

const mocks = vi.hoisted(() => ({
  buildTransactionListItemsFromContext: vi.fn(),
  getTransactionGroupContextLookups: vi.fn(),
  loadTransactionGroupLoaderContextForRecords: vi.fn(),
}));

vi.mock("internal/transaction/service/read/transactionContext", () => ({
  buildTransactionListItemsFromContext:
    mocks.buildTransactionListItemsFromContext,
  loadTransactionGroupLoaderContextForRecords:
    mocks.loadTransactionGroupLoaderContextForRecords,
}));

vi.mock("internal/transaction/util/grouping/contextLookups", () => ({
  getTransactionGroupContextLookups: mocks.getTransactionGroupContextLookups,
}));

const actualContextLookups = await vi.importActual<
  typeof import("internal/transaction/util/grouping/contextLookups")
>("internal/transaction/util/grouping/contextLookups");

import {
  loadStep4TransactionGroupItems,
  loadStep4TransactionGroupPage,
  loadStep4TransactionGroupView,
} from "internal/transaction/service/read/groupLoaders";

const currentLedger: CurrentLedger = {
  baseCurrency: "JPY",
  currentUserId: "user-1",
  currentUserRole: "owner",
  id: "ledger-1",
  name: "家庭账本",
};

function createRecord(
  id: string,
  transactionAt: string,
): TransactionRecordDbRow {
  return {
    created_at: transactionAt,
    created_by: "user-1",
    id,
    merchant_id: null,
    note: null,
    transaction_at: transactionAt,
    ledger_rate: 1,
    record_currency: null,
    type: "normal",
  };
}

function createContext(
  records: TransactionRecordDbRow[],
): TransactionGroupLoaderContext {
  return {
    accountColorById: new Map(),
    holderIdsByAccountId: new Map(),
    accounts: [],
    categories: [],
    currentLedger,
    items: [],
    merchants: [],
    // 每笔普通记录都由 account-1 付款，账户筛选可以命中。
    payments: records.map((record) => ({
      account_id: "account-1",
      amount: "100",
      balance_delta: "-100",
      sort_order: 0,
      transaction_record_id: record.id,
    })),
    recorders: [],
    records,
  };
}

function createGroupSummary(groupKey: string, latestTransactionAt: string) {
  return {
    group_id: `month:${groupKey}`,
    group_key: groupKey,
    group_label: "未知分组",
    missing_rate_count: 0,
    group_currency: "JPY",
    income: "0",
    expense: "100",
    balance: "-100",
    latest_transaction_at: latestTransactionAt,
    shared_payment_record_count: 0,
    shared_payment_record_total_amount: 0,
    transaction_count: 1,
  };
}

function createDependencies(listRecords: ReturnType<typeof vi.fn>) {
  return {
    transactionRepository: {
      listRecords,
      loadGroupSummaries: vi.fn(),
    },
  } as unknown as TransactionReadDependencies<TransactionGroupRepository>;
}

const accountFilters = {
  ...defaultTransactionFilters,
  accountId: "account-1",
};

describe("groupLoaders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadTransactionGroupLoaderContextForRecords.mockImplementation(
      async (
        _dependencies: TransactionReadDependencies,
        _ledger: CurrentLedger,
        records: TransactionRecordDbRow[],
      ) => createContext(records),
    );
    mocks.getTransactionGroupContextLookups.mockImplementation(
      actualContextLookups.getTransactionGroupContextLookups,
    );
    mocks.buildTransactionListItemsFromContext.mockReturnValue([]);
  });

  it("没有账户筛选的时间分组由数据库分组函数汇总，名称按最新记录时间生成", async () => {
    const listRecords = vi.fn();
    const dependencies = createDependencies(listRecords);
    vi.mocked(
      dependencies.transactionRepository.loadGroupSummaries,
    ).mockResolvedValue([
      {
        group_id: "month:2026-07",
        group_key: "2026-07",
        group_label: "未知分组",
        missing_rate_count: 0,
        group_currency: "JPY",
        income: "0",
        expense: "100",
        balance: "-100",
        latest_transaction_at: "2026-07-15T01:00:00.000Z",
        shared_payment_record_count: 0,
        shared_payment_record_total_amount: 0,
        transaction_count: 1,
      },
    ]);

    const page = await loadStep4TransactionGroupPage(
      dependencies,
      currentLedger,
      "month",
      20,
      { ...defaultTransactionFilters, categoryId: "category-1" },
    );

    expect(
      dependencies.transactionRepository.loadGroupSummaries,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        categoryId: "category-1",
        groupBy: "month",
        limit: 21,
        offset: 20,
      }),
    );
    expect(listRecords).not.toHaveBeenCalled();
    expect(page.groups[0]).toMatchObject({
      key: "2026-07",
      label: "2026年7月",
    });
    expect(page.nextOffset).toBeNull();
  });

  it("有账户 / 持有人筛选的时间分组也由数据库分组函数汇总，不逐批读取记录", async () => {
    const listRecords = vi.fn();
    const dependencies = createDependencies(listRecords);
    vi.mocked(
      dependencies.transactionRepository.loadGroupSummaries,
    ).mockResolvedValue([]);

    await loadStep4TransactionGroupPage(
      dependencies,
      currentLedger,
      "month",
      0,
      { ...accountFilters, holderId: "user-1" },
    );

    expect(
      dependencies.transactionRepository.loadGroupSummaries,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "account-1",
        groupBy: "month",
        holderId: "user-1",
      }),
    );
    expect(listRecords).not.toHaveBeenCalled();
    expect(
      mocks.loadTransactionGroupLoaderContextForRecords,
    ).not.toHaveBeenCalled();
  });

  it("按持有人分组由数据库分组函数汇总，并传入持有人筛选", async () => {
    const dependencies = createDependencies(vi.fn());
    vi.mocked(
      dependencies.transactionRepository.loadGroupSummaries,
    ).mockResolvedValue([]);

    await loadStep4TransactionGroupPage(
      dependencies,
      currentLedger,
      "holder",
      0,
      {
        ...defaultTransactionFilters,
        holderId: " user-me ",
      },
    );

    expect(
      dependencies.transactionRepository.loadGroupSummaries,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ groupBy: "holder", holderId: "user-me" }),
    );
  });

  it("非时间分组保留 SQL 返回的缺汇率数量", async () => {
    const dependencies = createDependencies(vi.fn());
    vi.mocked(
      dependencies.transactionRepository.loadGroupSummaries,
    ).mockResolvedValue([
      {
        group_id: "merchant:merchant-1",
        group_key: "merchant-1",
        group_label: "商家",
        missing_rate_count: 1,
        group_currency: "JPY",
        income: "0",
        expense: "100",
        balance: "-100",
        latest_transaction_at: "2026-07-15T01:00:00.000Z",
        shared_payment_record_count: 0,
        shared_payment_record_total_amount: 0,
        transaction_count: 2,
      },
    ]);

    const page = await loadStep4TransactionGroupPage(
      dependencies,
      currentLedger,
      "merchant",
      0,
      defaultTransactionFilters,
    );

    expect(page.groups[0].summary).toMatchObject({
      missingRateCount: 1,
      expense: "100",
    });
  });

  it("按商家分组时，没有商家的 unknown 组显示「无商家」", async () => {
    const dependencies = createDependencies(vi.fn());
    vi.mocked(
      dependencies.transactionRepository.loadGroupSummaries,
    ).mockResolvedValue([
      {
        group_id: "merchant:unknown",
        group_key: "unknown",
        group_label: "未知商家",
        missing_rate_count: 0,
        group_currency: "JPY",
        income: "0",
        expense: "100",
        balance: "-100",
        latest_transaction_at: "2026-07-15T01:00:00.000Z",
        shared_payment_record_count: 0,
        shared_payment_record_total_amount: 0,
        transaction_count: 1,
      },
    ]);

    const page = await loadStep4TransactionGroupPage(
      dependencies,
      currentLedger,
      "merchant",
      0,
      defaultTransactionFilters,
    );

    expect(page.groups[0].label).toBe("无商家");
  });

  it("分组日期边界与筛选日期边界取交集", async () => {
    const listRecords = vi.fn().mockResolvedValue([]);

    await loadStep4TransactionGroupItems(
      createDependencies(listRecords),
      currentLedger,
      "month",
      "2026-07",
      0,
      {
        ...defaultTransactionFilters,
        dateFrom: "2026-07-10",
        dateTo: "2026-07-20",
      },
    );

    expect(listRecords).toHaveBeenCalledWith(
      expect.objectContaining({
        dateEnd: "2026-07-20T15:00:00.000Z",
        dateStart: "2026-07-09T15:00:00.000Z",
        groupKeyPushDown: { groupBy: "month", groupKey: "2026-07" },
      }),
    );
  });

  it("组内列表行带上所在分组，行金额与组合计同口径", async () => {
    const record = createRecord("record-1", "2026-07-15T01:00:00.000Z");
    const listRecords = vi.fn().mockResolvedValueOnce([record]);

    await loadStep4TransactionGroupItems(
      createDependencies(listRecords),
      currentLedger,
      "month",
      "2026-07",
      0,
      defaultTransactionFilters,
    );

    expect(mocks.buildTransactionListItemsFromContext).toHaveBeenCalledWith(
      [record],
      expect.anything(),
      defaultTransactionFilters,
      { groupBy: "month", groupKey: "2026-07" },
    );
  });

  it("日期边界没有交集时直接返回空页", async () => {
    const listRecords = vi.fn();

    await expect(
      loadStep4TransactionGroupItems(
        createDependencies(listRecords),
        currentLedger,
        "month",
        "2026-07",
        0,
        {
          ...defaultTransactionFilters,
          dateFrom: "2026-08-01",
        },
      ),
    ).resolves.toEqual({ groups: [], nextOffset: null });
    expect(listRecords).not.toHaveBeenCalled();
  });

  it.each([
    ["merchant", "merchant-1", { merchantId: "merchant-2" }],
    ["member", "member-1", { memberId: "member-2" }],
  ] as const)(
    "%s 分组键与记录级筛选冲突时不扫描记录",
    async (groupBy, groupKey, filterOverride) => {
      const listRecords = vi.fn();

      await expect(
        loadStep4TransactionGroupItems(
          createDependencies(listRecords),
          currentLedger,
          groupBy,
          groupKey,
          0,
          { ...defaultTransactionFilters, ...filterOverride },
        ),
      ).resolves.toEqual({ groups: [], nextOffset: null });
      expect(listRecords).not.toHaveBeenCalled();
    },
  );
  it("组内只靠记录字段判断时按 offset 直接读取一页", async () => {
    const records = Array.from({ length: 21 }, (_, index) =>
      createRecord(`record-${index}`, "2026-07-15T01:00:00.000Z"),
    );
    const listRecords = vi.fn().mockResolvedValueOnce(records);

    const page = await loadStep4TransactionGroupItems(
      createDependencies(listRecords),
      currentLedger,
      "month",
      "2026-07",
      20,
      defaultTransactionFilters,
    );

    expect(listRecords).toHaveBeenCalledOnce();
    expect(listRecords).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 21, offset: 20 }),
    );
    expect(page.nextOffset).toBe(40);
    expect(
      mocks.loadTransactionGroupLoaderContextForRecords,
    ).toHaveBeenCalledWith(
      expect.anything(),
      currentLedger,
      records.slice(0, 20),
      { includeAttachmentCount: true },
    );
  });

  it("组内需要明细判断时从头扫描", async () => {
    const listRecords = vi.fn().mockResolvedValueOnce([]);

    await loadStep4TransactionGroupItems(
      createDependencies(listRecords),
      currentLedger,
      "month",
      "2026-07",
      20,
      { ...defaultTransactionFilters, categoryId: "category-1" },
    );

    expect(listRecords).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 100, offset: 0 }),
    );
  });

  it("打开明细时月份合计与最新一个月的记录同时读，不再等合计出来再读", async () => {
    const julyRecords = [
      createRecord("record-july-2", "2026-07-20T01:00:00.000Z"),
      createRecord("record-july-1", "2026-07-15T01:00:00.000Z"),
    ];
    const juneRecord = createRecord("record-june", "2026-06-30T01:00:00.000Z");
    let resolveSummaries: (value: unknown) => void = () => {};
    const listRecords = vi
      .fn()
      .mockResolvedValueOnce([...julyRecords, juneRecord]);
    const dependencies = createDependencies(listRecords);
    vi.mocked(
      dependencies.transactionRepository.loadGroupSummaries,
    ).mockReturnValue(
      new Promise((resolve) => {
        resolveSummaries = resolve;
      }) as never,
    );

    const viewPromise = loadStep4TransactionGroupView(
      dependencies,
      currentLedger,
      "month",
      defaultTransactionFilters,
    );
    await vi.waitFor(() => expect(listRecords).toHaveBeenCalledOnce());
    resolveSummaries([
      createGroupSummary("2026-07", "2026-07-20T01:00:00.000Z"),
      createGroupSummary("2026-06", "2026-06-30T01:00:00.000Z"),
    ]);
    const view = await viewPromise;

    expect(listRecords).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 21, offset: 0 }),
    );
    expect(listRecords.mock.calls[0][0]).not.toHaveProperty("groupKeyPushDown");
    expect(
      mocks.loadTransactionGroupLoaderContextForRecords,
    ).toHaveBeenCalledWith(expect.anything(), currentLedger, julyRecords, {
      includeAttachmentCount: true,
    });
    expect(view.initialExpandedGroupId).toBe(view.groups[0]?.id);
    expect(view.groups[0]?.key).toBe("2026-07");
  });

  it("最新记录所在月份与合计第一组不同时，按第一组重新读取", async () => {
    const juneRecord = createRecord("record-june", "2026-06-30T01:00:00.000Z");
    const listRecords = vi
      .fn()
      .mockResolvedValueOnce([
        createRecord("record-july", "2026-07-20T01:00:00.000Z"),
      ])
      .mockResolvedValueOnce([juneRecord]);
    const dependencies = createDependencies(listRecords);
    vi.mocked(
      dependencies.transactionRepository.loadGroupSummaries,
    ).mockResolvedValue([
      createGroupSummary("2026-06", "2026-06-30T01:00:00.000Z"),
    ]);

    await loadStep4TransactionGroupView(
      dependencies,
      currentLedger,
      "month",
      defaultTransactionFilters,
    );

    expect(listRecords).toHaveBeenCalledTimes(2);
    expect(listRecords).toHaveBeenLastCalledWith(
      expect.objectContaining({
        groupKeyPushDown: { groupBy: "month", groupKey: "2026-06" },
      }),
    );
    expect(
      mocks.loadTransactionGroupLoaderContextForRecords,
    ).toHaveBeenCalledWith(expect.anything(), currentLedger, [juneRecord], {
      includeAttachmentCount: true,
    });
  });

  it("需要明细判断的筛选仍等合计出来后再读第一组", async () => {
    const listRecords = vi.fn().mockResolvedValue([]);
    const dependencies = createDependencies(listRecords);
    vi.mocked(
      dependencies.transactionRepository.loadGroupSummaries,
    ).mockResolvedValue([
      createGroupSummary("2026-07", "2026-07-20T01:00:00.000Z"),
    ]);

    await loadStep4TransactionGroupView(dependencies, currentLedger, "month", {
      ...defaultTransactionFilters,
      categoryId: "category-1",
    });

    expect(listRecords).toHaveBeenCalledOnce();
    expect(listRecords).toHaveBeenCalledWith(
      expect.objectContaining({
        groupKeyPushDown: { groupBy: "month", groupKey: "2026-07" },
        limit: 100,
      }),
    );
  });
});
