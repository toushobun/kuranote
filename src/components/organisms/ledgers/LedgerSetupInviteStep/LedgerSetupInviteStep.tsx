"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { translate } from "i18n/translate";
import { ErrorState } from "molecules/ui/ErrorState";
import { LoadingState } from "molecules/ui/LoadingState";
import { WizardActionBar } from "molecules/ui/WizardActionBar/WizardActionBar";
import { LedgerInviteEntry } from "organisms/ledgers/LedgerInviteEntry/LedgerInviteEntry";
import { LedgerInvitePendingProvider } from "organisms/ledgers/LedgerInvitePendingContext/LedgerInvitePendingContext";
import { WizardStepLayout } from "molecules/ui/WizardDialog/WizardStepLayout";
import type { LedgerSetupWizardStepProps } from "organisms/ledgers/LedgerSetupWizard/ledgerSetupWizardStepTypes";
import { SettingsEntryGroupCard } from "organisms/settings/SettingsEntryList/SettingsEntryList";
import { designTokens } from "theme/theme";
import { typographyStyles } from "theme/typographyTokens";

import { useLedgerSetupInviteStep } from "./useLedgerSetupInviteStep";

/**
 * 向导第 6 步「邀请成员」：账本已完成并切换为当前账本。
 * 邀请 UI 直接复用账本设置页的 LedgerInviteEntry；进度中的草稿已过期，只使用新账本 ID 与名称。
 * 账本已完成，不能返回上一步，只提供「完成」进入完成页。
 */
export function LedgerSetupInviteStep({
  actions,
  onFinish,
  progress,
}: LedgerSetupWizardStepProps) {
  const { id: ledgerId, name: ledgerName } = progress.setup;
  const step = useLedgerSetupInviteStep({ actions, ledgerId });

  return (
    <WizardStepLayout
      actions={
        <WizardActionBar
          next={{
            label: translate("ledgerSetup.invite.finish"),
            onClick: () => onFinish(step.placeholderMemberCount),
          }}
        />
      }
    >
      <Stack spacing={2}>
        <Alert severity="success" sx={noticeSx}>
          {translate("ledgerSetup.invite.createdNotice")}
        </Alert>

        <Stack spacing={0.75}>
          <Typography component="h3" sx={titleSx}>
            {translate("ledgerSetup.invite.title")}
          </Typography>
          <Typography color="textSecondary" variant="body2">
            {translate("ledgerSetup.invite.description")}
          </Typography>
        </Stack>

        {step.status === "loading" ? (
          <LoadingState
            description={null}
            title={translate("ledgerSetup.invite.loading")}
          />
        ) : step.status === "error" || !step.members ? (
          <ErrorState
            action={
              <Button onClick={step.retry} variant="outlined">
                {translate("ledgerSetup.invite.retry")}
              </Button>
            }
            description={step.errorMessage}
            title={translate("ledgerSetup.invite.loadErrorTitle")}
          />
        ) : (
          <LedgerInvitePendingProvider
            pendingInvites={step.members.pendingInvites}
          >
            <SettingsEntryGroupCard
              label={translate("ledgerSetup.invite.title")}
            >
              <LedgerInviteEntry
                action={step.inviteAction}
                canInvite
                ledgerId={ledgerId}
                ledgerName={ledgerName}
                placeholderMemberActions={step.placeholderMemberActions}
                placeholderMembers={step.members.placeholderMembers}
              />
            </SettingsEntryGroupCard>
          </LedgerInvitePendingProvider>
        )}

        <Typography color="textSecondary" variant="body2">
          {translate("placeholderMember.notMemberNote")}
        </Typography>
      </Stack>
    </WizardStepLayout>
  );
}

const noticeSx = {
  borderRadius: `${designTokens.radius.item}px`,
  fontWeight: 700,
};

const titleSx = {
  ...typographyStyles.cardTitle,
  fontSize: 20,
  fontWeight: 900,
};
