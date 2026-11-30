import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { ledgerSetupWizardLauncherActions } from "internal/ledger/adapter/next/ledgerSetupWizardLauncherActions";
import { loadLedgerSetupInProgressSummary } from "internal/ledger/adapter/next/loadLedgerSetupWizard";

/** 仅无当前账本时读取创建进度，正常页面继续使用已有读取路径。 */
export async function loadNoLedgerPageState() {
  const { currentLedger } = await getCurrentLedgerContext();

  if (currentLedger) return null;

  return {
    setupInProgress: await loadLedgerSetupInProgressSummary(),
    setupWizardActions: ledgerSetupWizardLauncherActions,
  };
}
