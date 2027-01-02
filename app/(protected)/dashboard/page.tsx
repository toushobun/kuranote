import { ledgerSetupWizardLauncherActions } from "internal/ledger/adapter/next/ledgerSetupWizardLauncherActions";
import { loadLedgerSetupInProgressSummary } from "internal/ledger/adapter/next/loadLedgerSetupWizard";
import { loadRecurringReminders } from "internal/recurring/adapter/next/loadRecurringReminders";
import { loadDashboardView } from "internal/statistics/adapter/next/loadStatisticsViews";
import { voidTransactions } from "internal/transaction/adapter/next/actions";
import { loadHomeGreetingContext } from "internal/user/adapter/next/loadHomeGreetingContext";
import { DashboardCachedView } from "templates/dashboard/DashboardCachedPage";

export default async function DashboardPage() {
  const [data, greeting, recurringReminders] = await Promise.all([
    loadDashboardView(),
    loadHomeGreetingContext(),
    loadRecurringReminders(),
  ]);
  // 只有没有已完成账本时才需要「继续创建」，有已完成账本时不读取创建中账本。
  const setupInProgress =
    data.hasLedger === false ? await loadLedgerSetupInProgressSummary() : null;

  return (
    <DashboardCachedView
      cacheable={data.hasLedger !== false}
      data={{ data, greeting, recurringReminders, setupInProgress }}
      staticProps={{
        deleteTransactionsAction: voidTransactions,
        setupWizardActions: ledgerSetupWizardLauncherActions,
      }}
    />
  );
}
