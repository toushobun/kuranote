import type { TransactionDashboardQueryService } from "internal/transaction";

type TransactionDashboardData = Awaited<
  ReturnType<TransactionDashboardQueryService["getDashboardData"]>
>;

export type DashboardViewData = {
  accountSummaries: {
    balance: number | string;
    currency: string;
    iconUrl: string | null;
    id: string;
    name: string;
  }[];
  hasLedger?: boolean;
  monthLabel: string;
  monthSummary: TransactionDashboardData["monthSummary"];
  recentTransactions: TransactionDashboardData["recentTransactions"];
};
