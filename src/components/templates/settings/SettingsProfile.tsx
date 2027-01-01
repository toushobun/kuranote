"use client";

import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import KeyRoundedIcon from "@mui/icons-material/KeyRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import StickyNote2OutlinedIcon from "@mui/icons-material/StickyNote2Outlined";
import Stack from "@mui/material/Stack";
import { type ReactNode, useState } from "react";

import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import type {
  GoogleIdentityLinkFeedback,
  GoogleIdentityStatus,
} from "internal/auth";
import type { UserLedgerDisplayName } from "internal/user";
import {
  ProfileAccountLinking,
  profileAccountLinkingEntry,
} from "organisms/settings/ProfileAccountLinking/ProfileAccountLinking";
import { ProfileNicknameDialog } from "organisms/settings/ProfileNicknameDialog/ProfileNicknameDialog";
import { ProfilePasswordDialog } from "organisms/settings/ProfilePasswordDialog/ProfilePasswordDialog";
import { LogoutWithPendingUploadsForm } from "organisms/transactions/TransactionSaveQueue/LogoutWithPendingUploadsForm";
import { ProfileSummaryCard } from "organisms/settings/ProfileSummaryCard/ProfileSummaryCard";
import {
  SettingsEntryButton,
  SettingsEntryGroupCard,
} from "organisms/settings/SettingsEntryList/SettingsEntryList";
import type { ServerAction } from "types/actions";
import type {
  ChangePasswordAction,
  GoogleIdentityLinkAction,
  PasswordChangeOtpAction,
} from "types/auth";
import type { AvatarAction, DisplayNameAction } from "types/user";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

type SettingsProfileTemplateProps = {
  changePasswordAction: ChangePasswordAction;
  currentLedgerId: string | null;
  googleIdentity: GoogleIdentityStatus;
  googleIdentityLinkFeedback: GoogleIdentityLinkFeedback | null;
  ledgers: readonly UserLedgerDisplayName[];
  linkGoogleIdentityAction: GoogleIdentityLinkAction;
  logoutAction: ServerAction;
  profile: {
    avatarUrl: string | null;
    displayName: string;
    email: string | null;
  };
  requestPasswordChangeOtpAction: PasswordChangeOtpAction;
  unlinkGoogleIdentityAction: GoogleIdentityLinkAction;
  updateAvatarAction: AvatarAction;
  updateDisplayNameAction: DisplayNameAction;
};

export function SettingsProfileTemplate({
  changePasswordAction,
  currentLedgerId,
  googleIdentity,
  googleIdentityLinkFeedback,
  ledgers,
  linkGoogleIdentityAction,
  logoutAction,
  profile,
  requestPasswordChangeOtpAction,
  unlinkGoogleIdentityAction,
  updateAvatarAction,
  updateDisplayNameAction,
}: SettingsProfileTemplateProps) {
  const [isNicknameDialogOpen, setIsNicknameDialogOpen] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);

  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settings,
        label: translate("settings.profilePage.backToSettings"),
      }}
      title={translate("settings.profilePage.title")}
    >
      <Stack spacing={1.25}>
        <ProfileSummaryCard
          avatarUrl={profile.avatarUrl}
          displayName={profile.displayName}
          email={profile.email}
          updateAvatarAction={updateAvatarAction}
        />

        <SettingsProfileEntryGroups
          accountLinking={
            <ProfileAccountLinking
              googleIdentity={googleIdentity}
              isLast
              linkAction={linkGoogleIdentityAction}
              linkFeedback={googleIdentityLinkFeedback}
              unlinkAction={unlinkGoogleIdentityAction}
            />
          }
          displayName={profile.displayName}
          onNicknameClick={() => setIsNicknameDialogOpen(true)}
          onPasswordClick={() => setIsPasswordDialogOpen(true)}
          renderLogout={(button) => (
            <LogoutWithPendingUploadsForm
              action={logoutAction}
              confirmLabel={translate("settings.profileEntry.logout")}
            >
              {button}
            </LogoutWithPendingUploadsForm>
          )}
        />
      </Stack>

      <ProfileNicknameDialog
        action={updateDisplayNameAction}
        currentDisplayName={profile.displayName}
        currentLedgerId={currentLedgerId}
        ledgers={ledgers}
        onClose={() => setIsNicknameDialogOpen(false)}
        open={isNicknameDialogOpen}
      />
      <ProfilePasswordDialog
        changePasswordAction={changePasswordAction}
        email={profile.email}
        onClose={() => setIsPasswordDialogOpen(false)}
        open={isPasswordDialogOpen}
        requestOtpAction={requestPasswordChangeOtpAction}
      />
    </SettingsPageLayout>
  );
}

/**
 * 个人主页的入口列表（昵称、密码、账号绑定、临时备忘录、API 令牌、退出登录）。
 * 加载画面不传操作：入口照常显示，昵称读到后再补上。
 */
export function SettingsProfileEntryGroups({
  accountLinking = (
    <SettingsEntryButton
      expanded={false}
      {...profileAccountLinkingEntry}
      isLast
    />
  ),
  displayName,
  onNicknameClick,
  onPasswordClick,
  renderLogout = (button) => button,
}: {
  accountLinking?: ReactNode;
  displayName?: string;
  onNicknameClick?: () => void;
  onPasswordClick?: () => void;
  renderLogout?: (button: ReactNode) => ReactNode;
}) {
  return (
    <>
      <SettingsEntryGroupCard
        label={translate("settings.profilePage.profileGroupLabel")}
      >
        <SettingsEntryButton
          icon={BadgeOutlinedIcon}
          isLast
          label={translate("settings.profileEntry.nickname")}
          onClick={onNicknameClick}
          trailing={displayName}
        />
      </SettingsEntryGroupCard>

      <SettingsEntryGroupCard
        label={translate("settings.profilePage.securityGroupLabel")}
      >
        <SettingsEntryButton
          icon={LockOutlinedIcon}
          isLast={false}
          label={translate("settings.profileEntry.password")}
          onClick={onPasswordClick}
        />
        {accountLinking}
      </SettingsEntryGroupCard>

      <SettingsEntryGroupCard
        label={translate("settings.profilePage.toolsGroupLabel")}
      >
        <SettingsEntryButton
          href={routePaths.settingsTemporaryMemo}
          icon={StickyNote2OutlinedIcon}
          isLast={false}
          label={translate("settings.profileEntry.temporaryMemo")}
        />
        <SettingsEntryButton
          href={routePaths.settingsApiTokens}
          icon={KeyRoundedIcon}
          isLast
          label={translate("settings.profileEntry.apiTokens")}
        />
      </SettingsEntryGroupCard>

      <SettingsEntryGroupCard
        label={translate("settings.profilePage.accountActionsGroupLabel")}
      >
        {renderLogout(
          <SettingsEntryButton
            icon={LogoutRoundedIcon}
            isLast
            label={translate("settings.profileEntry.logout")}
            tone="danger"
            type="submit"
          />,
        )}
      </SettingsEntryGroupCard>
    </>
  );
}
