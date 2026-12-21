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
  createRecordOnlyTransactionGroupLoaderContext: vi.fn(),
  getTransactionGroupContextLookups: vi.fn(),
  loadTransactionGroupLoaderContextForRecords: vi.fn(),
}));

vi.mock("internal/transaction/service/read/transactionContext", () => ({
  buildTransactionListItemsFromContext:
    mocks.buildTransactionListItemsFromContext,
  createRecordOnlyTransactionGroupLoaderContext:
    mocks.createRecordOnlyTransactionGroupLoaderContext,
  loadTransactionGroupLoaderContextForRecords:
    mocks.loadTransactionGroupLoaderContextForRecords,
}));

vi.mock("internal/transaction/util/grouping/contextLookups", () => ({
  getTransactionGroupContextLookups: mocks.getTransactionGroupContextLookups,
}));

import {
  loadStep4TransactionGroupItems,
  loadStep4TransactionGroupPage,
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
    payments: [],
    recorders: [],
    records,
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

function createMonthIso(offset: number) {
  return new Date(Date.UTC(2026, 6 - offset, 15, 1)).toISOString();
}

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
    mocks.createRecordOnlyTransactionGroupLoaderContext.mockImplementation(
      (_ledger: CurrentLedger, records: TransactionRecordDbRow[]) =>
        createContext(records),
    );
    mocks.getTransactionGroupContextLookups.mockReturnValue({
      categoryById: new Map(),
      itemsByRecordId: new Map(),
      paymentsByRecordId: new Map(),
      tagsByRecordId: new Map(),
    });
    mocks.buildTransactionListItemsFromContext.mockReturnValue([]);
  });

  it("扫描到足够的时间分组后不再读取下一窗口，只为本页分组读取明细", async () => {
    const monthDates = Array.from({ length: 21 }, (_, index) =>
      createMonthIso(index),
    );
    const records = Array.from({ length: 500 }, (_, index) =>
      createRecord(`record-${index}`, monthDates[index % monthDates.length]),
    );
    const listRecords = vi.fn().mockResolvedValue(records);

    const result = await loadStep4TransactionGroupPage(
      createDependencies(listRecords),
      currentLedger,
      "month",
      0,
      defaultTransactionFilters,
    );

    expect(listRecords).toHaveBeenCalledOnce();
    expect(listRecords).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 500, offset: 0 }),
    );
    expect(result.groups).toHaveLength(20);
    expect(result.nextOffset).toBe(20);
    // 只靠记录字段即可筛选时，扫描阶段不读明细；第 21 个分组只用来判断有下一页。
    expect(
      mocks.loadTransactionGroupLoaderContextForRecords,
    ).toHaveBeenCalledOnce();
    const [, , pageRecords] =
      mocks.loadTransactionGroupLoaderContextForRecords.mock.calls[0];
    expect(pageRecords).toHaveLength(
      records.filter((record) => record.transaction_at !== monthDates[20])
        .length,
    );
  });

  it("完整窗口不足时继续扫描并在短窗口后停止", async () => {
    const firstWindow = Array.from({ length: 500 }, (_, index) =>
      createRecord(`record-${index}`, createMonthIso(0)),
    );
    const secondWindow = [createRecord("record-500", createMonthIso(1))];
    const listRecords = vi
      .fn()
      .mockResolvedValueOnce(firstWindow)
      .mockResolvedValueOnce(secondWindow);

    const result = await loadStep4TransactionGroupPage(
      createDependencies(listRecords),
      currentLedger,
      "month",
      0,
      defaultTransactionFilters,
    );

    expect(listRecords).toHaveBeenCalledTimes(2);
    expect(listRecords).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ offset: 500 }),
    );
    expect(result.groups).toHaveLength(2);
    expect(result.nextOffset).toBeNull();
  });

  it("后续页只汇总本页的分组", async () => {
    const records = Array.from({ length: 22 }, (_, index) =>
      createRecord(`record-${index}`, createMonthIso(index)),
    );
    const listRecords = vi.fn().mockResolvedValue(records);

    const result = await loadStep4TransactionGroupPage(
      createDependencies(listRecords),
      currentLedger,
      "month",
      20,
      defaultTransactionFilters,
    );

    expect(result.groups.map((group) => group.key)).toEqual([
      "2024-11",
      "2024-10",
    ]);
    expect(result.nextOffset).toBeNull();
    expect(
      mocks.loadTransactionGroupLoaderContextForRecords,
    ).toHaveBeenCalledWith(expect.anything(), currentLedger, [
      records[20],
      records[21],
    ]);
  });

  it("需要明细判断的筛选每批只读取这一批记录的明细", async () => {
    const firstWindow = Array.from({ length: 500 }, (_, index) =>
      createRecord(`record-${index}`, createMonthIso(0)),
    );
    const secondWindow = [createRecord("record-500", createMonthIso(1))];
    const listRecords = vi
      .fn()
      .mockResolvedValueOnce(firstWindow)
      .mockResolvedValueOnce(secondWindow);

    await loadStep4TransactionGroupPage(
      createDependencies(listRecords),
      currentLedger,
      "month",
      0,
      { ...defaultTransactionFilters, accountId: "account-1" },
    );

    const loadedRecordSets =
      mocks.loadTransactionGroupLoaderContextForRecords.mock.calls.map(
        ([, , loadedRecords]) => loadedRecords,
      );
    expect(loadedRecordSets.slice(0, 2)).toEqual([firstWindow, secondWindow]);
    expect(
      mocks.createRecordOnlyTransactionGroupLoaderContext,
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
});
