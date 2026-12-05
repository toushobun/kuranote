import type { ComponentProps } from "react";

import { noLedgerMessages } from "config/noLedgerMessages";
import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { ledgerSetupWizardLauncherActions } from "internal/ledger/adapter/next/ledgerSetupWizardLauncherActions";
import { loadLedgerSetupInProgressSummary } from "internal/ledger/adapter/next/loadLedgerSetupWizard";

import { NoLedgerPageTemplate } from "./NoLedgerPage";

type NoLedgerPageKey = keyof typeof noLedgerMessages.pages;
type NoLedgerPageOverrides = Partial<
  Pick<ComponentProps<typeof NoLedgerPageTemplate>, "back" | "title">
>;

/** 仅无当前账本时读取创建进度并组装对应页面。 */
export async function loadNoLedgerPage(
  pageKey: NoLedgerPageKey,
  overrides?: NoLedgerPageOverrides,
) {
  const { currentLedger } = await getCurrentLedgerContext();

  if (currentLedger) return null;

  return (
    <NoLedgerPageTemplate
      {...noLedgerMessages.pages[pageKey]}
      {...overrides}
      setupInProgress={await loadLedgerSetupInProgressSummary()}
      setupWizardActions={ledgerSetupWizardLauncherActions}
    />
  );
}
