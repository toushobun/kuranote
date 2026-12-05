"use client";

import type { ComponentProps } from "react";

import { NoLedgerEmptyState } from "organisms/ledgers/NoLedgerEmptyState/NoLedgerEmptyState";
import { LedgerSetupWizardLauncher } from "organisms/ledgers/LedgerSetupWizardLauncher/LedgerSetupWizardLauncher";
import { useLedgerSetupWizardLauncher } from "organisms/ledgers/LedgerSetupWizardLauncher/useLedgerSetupWizardLauncher";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  LedgerSetupInProgressSummary,
  LedgerSetupWizardLauncherActions,
} from "types/ledgers";

type NoLedgerPageTemplateProps = Pick<
  ComponentProps<typeof SettingsPageLayout>,
  "back" | "title"
> & {
  description: string;
  setupInProgress: LedgerSetupInProgressSummary | null;
  setupWizardActions: LedgerSetupWizardLauncherActions;
};

export function NoLedgerPageTemplate({
  back,
  description,
  setupInProgress,
  setupWizardActions,
  title,
}: NoLedgerPageTemplateProps) {
  const launcher = useLedgerSetupWizardLauncher(setupWizardActions);

  return (
    <SettingsPageLayout back={back} title={title}>
      <NoLedgerEmptyState
        description={description}
        launcher={launcher}
        setupInProgress={setupInProgress}
      />
      <LedgerSetupWizardLauncher launcher={launcher} />
    </SettingsPageLayout>
  );
}
