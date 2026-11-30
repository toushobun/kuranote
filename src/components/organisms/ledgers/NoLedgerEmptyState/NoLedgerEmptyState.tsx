"use client";

import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";

import { CreateButton } from "atoms/ui/CreateButton";
import { actionPendingMessages } from "config/actionPendingMessages";
import {
  ledgerSetupEntryMessages,
  ledgerSetupWizardMessages,
} from "config/ledgerSetupMessages";
import { noLedgerMessages } from "config/noLedgerMessages";
import { EmptyState } from "molecules/ui/EmptyState";
import { LedgerSetupWizardLauncher } from "organisms/ledgers/LedgerSetupWizardLauncher/LedgerSetupWizardLauncher";
import type { useLedgerSetupWizardLauncher } from "organisms/ledgers/LedgerSetupWizardLauncher/useLedgerSetupWizardLauncher";
import type { LedgerSetupInProgressSummary } from "types/ledgers";

type NoLedgerEmptyStateProps = {
  description: string;
  launcher: ReturnType<typeof useLedgerSetupWizardLauncher>;
  setupInProgress: LedgerSetupInProgressSummary | null;
};

export function NoLedgerEmptyState({
  description,
  launcher,
  setupInProgress,
}: NoLedgerEmptyStateProps) {
  const intent = setupInProgress ? "resume" : "create";

  return (
    <>
      <EmptyState
        action={
          <CreateButton
            onClick={() => launcher.openWizard(intent)}
            pending={
              launcher.state.status === "loading" &&
              launcher.state.intent === intent
            }
            pendingLabel={
              setupInProgress
                ? actionPendingMessages.continue
                : actionPendingMessages.createLedger
            }
          >
            {setupInProgress
              ? ledgerSetupEntryMessages.continue
              : ledgerSetupWizardMessages.title}
          </CreateButton>
        }
        description={description}
        illustration={<MenuBookRoundedIcon color="primary" fontSize="large" />}
        title={noLedgerMessages.title}
      />
      <LedgerSetupWizardLauncher launcher={launcher} />
    </>
  );
}
