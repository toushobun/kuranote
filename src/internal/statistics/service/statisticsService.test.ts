// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { statisticsErrorMessages } from "internal/statistics/errors";
import type { CurrentLedgerRole } from "internal/ledger";
import {
  AuthenticationError,
  NotFoundError,
} from "internal/shared/errors/appError";
import type { StatisticsRepository } from "internal/statistics/repository/statisticsRepository";
import { createStatisticsService } from "internal/statistics/service/statisticsService";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";

function createRepository(
  overrides: Partial<StatisticsRepository> = {},
): StatisticsRepository {
  return {
    findLedger: vi.fn().mockResolvedValue({
      baseCurrency: "JPY",
      id: ledgerId,
      name: "家庭账本",
    }),
    listDashboardAccounts: vi.fn().mockResolvedValue([]),
    listDashboardAccountUsageCounts: vi.fn().mockResolvedValue(new Map()),
    loadMonthlySource: vi.fn().mockResolvedValue({
      categories: [],
      items: [],
      records: [],
    }),
    ...overrides,
  };
}

function createService({
  currentUserId = userId,
  repository = createRepository(),
  role = "member",
}: {
  currentUserId?: string | null;
  repository?: StatisticsRepository;
  role?: CurrentLedgerRole | null;
} = {}) {
  const transactionDashboardQueryService = {
    getDashboardData: vi.fn().mockResolvedValue({
      monthSummary: {
        balance: "-1200",
        currency: "JPY",
        expense: "1200",
        income: "0",
      },
      recentTransactions: [],
    }),
  };
  const ledgerAccessService = {
    getActiveMemberRole: vi.fn().mockResolvedValue(role),
  };
  const merchantQueryService = {
    findSummariesByIds: vi.fn().mockResolvedValue([]),
    listActiveOptionsWithTags: vi.fn(),
    listActiveOptions: vi.fn().mockResolvedValue([]),
  };

  return {
    ledgerAccessService,
    merchantQueryService,
    repository,
    service: createStatisticsService({
      currentUserId,
      ledgerAccessService,
      merchantQueryService,
      now: () => new Date("2026-06-15T12:00:00.000Z"),
      statisticsRepository: repository,
      transactionDashboardQueryService,
    }),
    transactionDashboardQueryService,
  };
}

describe("StatisticsService", () => {
  it("未登录时拒绝读取统计数据", async () => {
    const { repository, service } = createService({ currentUserId: null });

    await expect(service.getDashboard({ ledgerId })).rejects.toBeInstanceOf(
      AuthenticationError,
    );
    expect(repository.findLedger).not.toHaveBeenCalled();
  });

  it("非账本成员读取统计数据时返回统一的账本无效错误", async () => {
    const { repository, service } = createService({ role: null });

    await expect(service.getDashboard({ ledgerId })).rejects.toMatchObject({
      code: "ledger_invalid",
      message: statisticsErrorMessages.ledgerInvalid,
      name: NotFoundError.name,
    });
    expect(repository.listDashboardAccounts).not.toHaveBeenCalled();
  });

  it("账本记录不存在时返回统一的账本无效错误", async () => {
    const repository = createRepository({
      findLedger: vi.fn().mockResolvedValue(null),
    });
    const { service, transactionDashboardQueryService } = createService({
      repository,
    });

    await expect(service.getDashboard({ ledgerId })).rejects.toMatchObject({
      code: "ledger_invalid",
      message: statisticsErrorMessages.ledgerInvalid,
      name: NotFoundError.name,
    });
    expect(repository.listDashboardAccounts).not.toHaveBeenCalled();
    expect(
      transactionDashboardQueryService.getDashboardData,
    ).not.toHaveBeenCalled();
  });

  it("Dashboard 账户按当月使用笔数、上月使用笔数、余额、账户排序依次排列，最多 5 个", async () => {
    const account = (
      id: string,
      currentBalance: string,
      sortOrder: number,
    ) => ({
      createdAt: "2026-01-01T00:00:00.000Z",
      currency: "JPY",
      currentBalance,
      id,
      name: id,
      sortOrder,
      type: "cash" as const,
    });
    const repository = createRepository({
      listDashboardAccounts: vi
        .fn()
        .mockResolvedValue([
          account("unused-low", "10", 0),
          account("unused-high", "9000", 1),
          account("previous-month", "0", 2),
          account("current-once", "0", 3),
          account("current-twice", "0", 4),
          account("unused-same-a", "10", 5),
          account("unused-same-b", "10", 6),
        ]),
      listDashboardAccountUsageCounts: vi.fn().mockResolvedValue(
        new Map([
          ["current-once", { currentMonthCount: 1, previousMonthCount: 9 }],
          ["current-twice", { currentMonthCount: 2, previousMonthCount: 0 }],
          ["previous-month", { currentMonthCount: 0, previousMonthCount: 3 }],
        ]),
      ),
    });
    const { service } = createService({ repository });

    const view = await service.getDashboard({ ledgerId });

    expect(view.monthLabel).toBe("2026年6月");
    expect(repository.listDashboardAccountUsageCounts).toHaveBeenCalledWith({
      currentMonthStart: "2026-05-31T15:00:00.000Z",
      ledgerId,
      nextMonthStart: "2026-06-30T15:00:00.000Z",
      previousMonthStart: "2026-04-30T15:00:00.000Z",
    });
    expect(view.accountSummaries.map((item) => item.id)).toEqual([
      "current-twice",
      "current-once",
      "previous-month",
      "unused-high",
      "unused-low",
    ]);
  });

  it("月度统计连同上个月一起按标准化月份边界读取数据", async () => {
    const repository = createRepository();
    const { service } = createService({ repository });

    const view = await service.getMonthly({ ledgerId, month: "2026-06" });

    expect(repository.loadMonthlySource).toHaveBeenCalledWith({
      dateEnd: "2026-06-30T15:00:00.000Z",
      dateStart: "2026-04-30T15:00:00.000Z",
      ledgerId,
    });
    expect(view).toMatchObject({
      // 今天是 2026-06-15（JST 21 点）
      elapsedDayCount: 15,
      month: "2026-06",
      summary: { currency: "JPY" },
    });
  });

  it("上个月的记录只计入「比上月」，不计入本月", async () => {
    const categoryId = "00000000-0000-4000-8000-000000000043";
    const record = (id: string, transactionAt: string) => ({
      created_at: transactionAt,
      id,
      merchant_id: null,
      note: null,
      transaction_at: transactionAt,
      ledger_rate: 1,
      type: "normal",
    });
    const repository = createRepository({
      loadMonthlySource: vi.fn().mockResolvedValue({
        categories: [
          { id: categoryId, name: "餐饮", parent_id: null, type: "expense" },
        ],
        items: [
          {
            amount: "800",
            category_id: categoryId,
            transaction_record_id: "may",
          },
          {
            amount: "500",
            category_id: categoryId,
            transaction_record_id: "june",
          },
        ],
        records: [
          // 6 月 1 日 JST 0 点前一刻仍是 5 月
          record("may", "2026-05-31T14:59:59.000Z"),
          record("june", "2026-05-31T15:00:00.000Z"),
        ],
      }),
    });
    const { service } = createService({ repository });

    const view = await service.getMonthly({ ledgerId, month: "2026-06" });

    expect(view.summary.expense).toBe("500");
    expect(view.expense.previousTotal).toBe("800");
    expect(view.expense.dailyAmounts[0]).toBe("500");
  });

  it("月度统计通过商家窄接口使用展示名", async () => {
    const merchantId = "00000000-0000-4000-8000-000000000041";
    const recordId = "00000000-0000-4000-8000-000000000042";
    const categoryId = "00000000-0000-4000-8000-000000000043";
    const repository = createRepository({
      loadMonthlySource: vi.fn().mockResolvedValue({
        categories: [
          { id: categoryId, name: "餐饮", parent_id: null, type: "expense" },
        ],
        items: [
          {
            amount: "1200",
            category_id: categoryId,
            transaction_record_id: recordId,
          },
        ],
        records: [
          {
            created_at: "2026-06-15T01:00:00.000Z",
            id: recordId,
            merchant_id: merchantId,
            note: null,
            transaction_at: "2026-06-15T01:00:00.000Z",
            ledger_rate: 1,
            type: "normal",
          },
        ],
      }),
    });
    const { merchantQueryService, service } = createService({ repository });
    merchantQueryService.findSummariesByIds.mockResolvedValue([
      { icon_url: null, id: merchantId, name: "展示别名" },
    ]);

    const view = await service.getMonthly({ ledgerId, month: "2026-06" });

    expect(merchantQueryService.findSummariesByIds).toHaveBeenCalledWith({
      ledgerId,
      merchantIds: [merchantId],
    });
    expect(view.expense.merchantRanking[0]?.name).toBe("展示别名");
  });
});
