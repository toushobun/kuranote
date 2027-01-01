"use client";

import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";

import { CreateButton } from "atoms/ui/CreateButton";
import { translate } from "i18n/translate";
import {
  ledgerSetupEntryMessages,
  ledgerSetupWizardMessages,
} from "config/ledgerSetupMessages";
import { noLedgerMessages } from "config/noLedgerMessages";
import { EmptyState } from "molecules/ui/EmptyState";
import type { useLedgerSetupWizardLauncher } from "organisms/ledgers/LedgerSetupWizardLauncher/useLedgerSetupWizardLauncher";
import type { LedgerSetupInProgressSummary } from "types/ledgers";

type NoLedgerEmptyStateProps = {
  launcher: ReturnType<typeof useLedgerSetupWizardLauncher>;
  setupInProgress: LedgerSetupInProgressSummary | null;
};

export function NoLedgerEmptyState({
  launcher,
  setupInProgress,
}: NoLedgerEmptyStateProps) {
  const intent = setupInProgress ? "resume" : "create";

  return (
    <EmptyState
      action={
        <CreateButton
          onClick={(event) => launcher.openWizard(intent, event)}
          pending={
            launcher.state.status === "loading" &&
            launcher.state.intent === intent
          }
          pendingLabel={
            setupInProgress
              ? translate("actionPending.continue")
              : translate("actionPending.createLedger")
          }
        >
          {setupInProgress
            ? ledgerSetupEntryMessages.continue
            : ledgerSetupWizardMessages.title}
        </CreateButton>
      }
      illustration={<MenuBookRoundedIcon color="primary" fontSize="large" />}
      title={noLedgerMessages.title}
    />
  );
}
