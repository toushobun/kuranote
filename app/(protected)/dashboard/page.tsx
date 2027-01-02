import { ledgerSetupWizardLauncherActions } from "internal/ledger/adapter/next/ledgerSetupWizardLauncherActions";
import { loadLedgerSetupInProgressSummary } from "internal/ledger/adapter/next/loadLedgerSetupWizard";
import { loadRecurringReminders } from "internal/recurring/adapter/next/loadRecurringReminders";
import { loadDashboardView } from "internal/statistics/adapter/next/loadStatisticsViews";
import { voidTransactions } from "internal/transaction/adapter/next/actions";
import { loadHomeGreetingContext } from "internal/user/adapter/next/loadHomeGreetingContext";
import { DashboardTemplate } from "templates/dashboard/Dashboard";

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
    <DashboardTemplate
      data={data}
      deleteTransactionsAction={voidTransactions}
      greeting={greeting}
      recurringReminders={recurringReminders}
      setupInProgress={setupInProgress}
      setupWizardActions={ledgerSetupWizardLauncherActions}
    />
  );
}
