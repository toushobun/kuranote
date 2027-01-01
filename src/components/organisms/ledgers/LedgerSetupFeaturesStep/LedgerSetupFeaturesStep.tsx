"use client";

import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { translate } from "i18n/translate";
import { WizardActionBar } from "molecules/ui/WizardActionBar/WizardActionBar";
import { WizardStepLayout } from "molecules/ui/WizardDialog/WizardStepLayout";
import type { LedgerSetupWizardStepProps } from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardStepTypes";
import { LedgerMultiAccountPaymentSetting } from "organisms/ledgers/LedgerMultiAccountPaymentSetting/LedgerMultiAccountPaymentSetting";
import { LedgerSpecialStatusSetting } from "organisms/ledgers/LedgerSpecialStatusSetting/LedgerSpecialStatusSetting";
import { typographyStyles } from "theme/typographyTokens";

export function LedgerSetupFeaturesStep({
  progress,
  onNext,
  onPrevious,
  onProgressChange,
}: LedgerSetupWizardStepProps) {
  const { draft } = progress.setup;
  function update(features: typeof draft.features) {
    onProgressChange({
      ...progress,
      setup: {
        ...progress.setup,
        draft: { ...draft, features },
      },
    });
  }

  return (
    <WizardStepLayout
      actions={
        <WizardActionBar
          next={{
            label: translate("ledgerSetup.wizard.next"),
            onClick: onNext,
          }}
          previous={{
            label: translate("ledgerSetup.wizard.previous"),
            onClick: onPrevious,
          }}
        />
      }
    >
      <Stack spacing={2.5}>
        <Stack spacing={0.75}>
          <Typography component="h3" sx={titleSx}>
            {translate("ledgerSetup.features.title")}
          </Typography>
        </Stack>
        <LedgerSpecialStatusSetting
          enabled={draft.features.specialStatusEnabled}
          onChange={(specialStatusEnabled) =>
            update({ ...draft.features, specialStatusEnabled })
          }
        />
        <LedgerMultiAccountPaymentSetting
          enabled={draft.features.multiAccountPaymentEnabled}
          onChange={(multiAccountPaymentEnabled) =>
            update({ ...draft.features, multiAccountPaymentEnabled })
          }
        />
      </Stack>
    </WizardStepLayout>
  );
}

const titleSx = {
  ...typographyStyles.cardTitle,
  fontSize: 20,
  fontWeight: 900,
};
