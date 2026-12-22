import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import { statisticsErrorMessages } from "internal/statistics/errors";
import type { CurrentLedger } from "internal/ledger";
import {
  requireActiveLedgerMemberRole,
  type LedgerAccessService,
} from "internal/ledger";
import type { MerchantQueryService } from "internal/merchant";
import {
  AuthenticationError,
  NotFoundError,
} from "internal/shared/errors/appError";
import type {
  DashboardAccountSummaryRecord,
  DashboardAccountUsageCount,
  StatisticsRepository,
} from "internal/statistics/repository/statisticsRepository";
import type { DashboardViewData } from "internal/statistics/service/read/dashboardView";
import { buildStatisticsViewData } from "internal/statistics/service/read/statisticsView";
import { getDashboardDateRange } from "internal/statistics/util/dashboardDateRange";
import type { TransactionDashboardQueryService } from "internal/transaction";
import type { StatisticsViewData } from "internal/statistics/entity/statistics";
import {
  formatDateKey,
  getMonthBounds,
  normalizeMonth,
  shiftMonth,
} from "utils/transactions";

// 首页账户余额最多显示的账户数。
const dashboardAccountLimit = 5;

export interface StatisticsService {
  getDashboard(input: { ledgerId: string }): Promise<DashboardViewData>;
  getMonthly(input: {
    ledgerId: string;
    month?: string | null;
  }): Promise<StatisticsViewData>;
}

type StatisticsServiceDependencies = {
  currentUserId: string | null;
  ledgerAccessService: LedgerAccessService;
  merchantQueryService: MerchantQueryService;
  now?: () => Date;
  statisticsRepository: StatisticsRepository;
  transactionDashboardQueryService: TransactionDashboardQueryService;
};

export function createStatisticsService({
  currentUserId,
  ledgerAccessService,
  merchantQueryService,
  now = () => new Date(),
  statisticsRepository,
  transactionDashboardQueryService,
}: StatisticsServiceDependencies): StatisticsService {
  function requireUserId(): string {
    if (!currentUserId) {
      throw new AuthenticationError(
        "auth_required",
        sharedErrorMessages.authRequired,
      );
    }
    return currentUserId;
  }

  async function requireLedger(ledgerId: string): Promise<CurrentLedger> {
    const userId = requireUserId();
    const [role, ledger] = await Promise.all([
      requireActiveLedgerMemberRole(ledgerAccessService, { ledgerId, userId }),
      statisticsRepository.findLedger(ledgerId),
    ]);

    if (!ledger) {
      throw new NotFoundError(
        "ledger_invalid",
        statisticsErrorMessages.ledgerInvalid,
      );
    }

    return {
      baseCurrency: ledger.baseCurrency,
      currentUserId: userId,
      currentUserRole: role,
      id: ledger.id,
      name: ledger.name,
    };
  }

  return {
    async getDashboard({ ledgerId }) {
      const ledger = await requireLedger(ledgerId);
      const { monthEndIso, monthLabel, monthStartIso, previousMonthStartIso } =
        getDashboardDateRange(now());
      const [transactionData, accounts, usageCounts] = await Promise.all([
        transactionDashboardQueryService.getDashboardData({
          currentLedger: ledger,
          dateEnd: monthEndIso,
          dateStart: monthStartIso,
        }),
        statisticsRepository.listDashboardAccounts(ledger.id),
        statisticsRepository.listDashboardAccountUsageCounts({
          currentMonthStart: monthStartIso,
          ledgerId: ledger.id,
          nextMonthStart: monthEndIso,
          previousMonthStart: previousMonthStartIso,
        }),
      ]);

      return {
        accountSummaries: sortDashboardAccountsByUsage(accounts, usageCounts)
          .slice(0, dashboardAccountLimit)
          .map((account) => ({
            balance: account.currentBalance,
            currency: account.currency,
            iconUrl: account.iconUrl,
            id: account.id,
            name: account.name,
          })),
        hasLedger: true,
        monthLabel,
        monthSummary: transactionData.monthSummary,
        recentTransactions: transactionData.recentTransactions,
      };
    },

    async getMonthly({ ledgerId, month }) {
      const ledger = await requireLedger(ledgerId);
      const normalizedMonth = normalizeMonth(month);
      const { endIso, startIso } = getMonthBounds(normalizedMonth);
      const previousMonthStartIso = getMonthBounds(
        shiftMonth(normalizedMonth, -1),
      ).startIso;
      // 上个月一起读取，用于「比上月」。
      const source = await statisticsRepository.loadMonthlySource({
        dateEnd: endIso,
        dateStart: previousMonthStartIso,
        ledgerId: ledger.id,
      });
      const monthStartMs = Date.parse(startIso);
      const records = source.records.filter(
        (record) => Date.parse(record.transaction_at) >= monthStartMs,
      );
      const previousRecords = source.records.filter(
        (record) => Date.parse(record.transaction_at) < monthStartMs,
      );
      const merchantIds = [
        ...new Set(
          records
            .map((record) => record.merchant_id)
            .filter((merchantId): merchantId is string => merchantId !== null),
        ),
      ];
      const merchants =
        merchantIds.length > 0
          ? await merchantQueryService.findSummariesByIds({
              ledgerId: ledger.id,
              merchantIds,
            })
          : [];

      return buildStatisticsViewData({
        categories: source.categories,
        currency: ledger.baseCurrency,
        items: source.items,
        merchants,
        month: normalizedMonth,
        previousRecords,
        records,
        todayDateKey: formatDateKey(now().toISOString()),
      });
    },
  };
}

/**
 * 首页账户余额排序（#1271）：
 * 当月使用笔数多的在前 → 上月使用笔数多的在前 → 余额高的在前 → 账户管理里的排序 → 创建时间。
 */
function sortDashboardAccountsByUsage(
  accounts: DashboardAccountSummaryRecord[],
  usageCounts: Map<string, DashboardAccountUsageCount>,
) {
  const usageOf = (accountId: string) =>
    usageCounts.get(accountId) ?? {
      currentMonthCount: 0,
      previousMonthCount: 0,
    };

  return [...accounts].sort((a, b) => {
    const aUsage = usageOf(a.id);
    const bUsage = usageOf(b.id);

    if (aUsage.currentMonthCount !== bUsage.currentMonthCount) {
      return bUsage.currentMonthCount - aUsage.currentMonthCount;
    }
    if (aUsage.previousMonthCount !== bUsage.previousMonthCount) {
      return bUsage.previousMonthCount - aUsage.previousMonthCount;
    }
    const balanceDiff = Number(b.currentBalance) - Number(a.currentBalance);
    if (balanceDiff !== 0) return balanceDiff;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;

    return a.createdAt.localeCompare(b.createdAt);
  });
}
