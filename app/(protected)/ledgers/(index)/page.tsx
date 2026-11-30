import {
  ledgerSwitchResultValues,
  type LedgerSwitchResultValue,
} from "config/paths";
import { createRequestContainer } from "internal/container";
import { updateCurrentLedger } from "internal/ledger/adapter/next/actions/currentLedger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { ledgerSetupWizardLauncherActions } from "internal/ledger/adapter/next/ledgerSetupWizardLauncherActions";
import { loadLedgerSetupInProgressSummary } from "internal/ledger/adapter/next/loadLedgerSetupWizard";
import { LedgersActionStateTemplate } from "templates/ledgers/LedgersActionState";

function getLedgerSwitchResult(
  result: string | undefined,
): LedgerSwitchResultValue | null {
  if (result === ledgerSwitchResultValues.switched) {
    return ledgerSwitchResultValues.switched;
  }

  return null;
}

export default async function LedgersRoute({
  searchParams,
}: {
  searchParams: Promise<{ result?: string }>;
}) {
  const [{ currentLedger, ledgers }, resolvedSearchParams] = await Promise.all([
    getCurrentLedgerContext(),
    searchParams,
  ]);

  const dependencies = await createServerRequestDependencies();
  const container = createRequestContainer(dependencies);
  const [memberCountByLedgerId, setupInProgress] = await Promise.all([
    container.ledger.service.getMemberCounts(
      ledgers.map((ledger) => ledger.id),
    ),
    loadLedgerSetupInProgressSummary(),
  ]);
  const ledgersWithMemberCount = ledgers.map((ledger) => ({
    ...ledger,
    memberCount: memberCountByLedgerId.get(ledger.id) ?? 0,
  }));

  return (
    <LedgersActionStateTemplate
      currentLedgerId={currentLedger?.id ?? null}
      ledgers={ledgersWithMemberCount}
      setupInProgress={setupInProgress}
      setupWizardActions={ledgerSetupWizardLauncherActions}
      switchResult={getLedgerSwitchResult(resolvedSearchParams.result)}
      updateCurrentLedgerAction={updateCurrentLedger}
    />
  );
}
