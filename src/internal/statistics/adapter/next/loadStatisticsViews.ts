"use server";

import {
  getCurrentLedgerContext,
  getCurrentLedgerOrRedirect,
} from "internal/ledger/adapter/next/currentLedger";
import { createRequestContainer } from "internal/container";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { getDashboardDateRange } from "internal/statistics/util/dashboardDateRange";
import { createTransactionAmountSummary } from "utils/transactions";

async function getStatisticsService() {
  const dependencies = await createServerRequestDependencies();
  return createRequestContainer(dependencies).statistics.service;
}

export async function loadDashboardView() {
  const context = await getCurrentLedgerContext();

  if (!context.currentLedger) {
    return {
      accountSummaries: [],
      hasLedger: false,
      monthLabel: getDashboardDateRange().monthLabel,
      monthSummary: createTransactionAmountSummary("JPY"),
      recentTransactions: [],
    };
  }

  return (await getStatisticsService()).getDashboard({
    ledgerId: context.currentLedger.id,
  });
}

export async function loadStatisticsView(month?: string | null) {
  const [currentLedger, service] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    getStatisticsService(),
  ]);

  return service.getMonthly({
    ledgerId: currentLedger.id,
    month,
  });
}
