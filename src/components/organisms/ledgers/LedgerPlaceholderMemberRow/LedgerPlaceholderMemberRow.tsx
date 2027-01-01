"use client";

import { translate } from "i18n/translate";
import { LedgerMemberAvatar } from "molecules/ledgers/LedgerMemberAvatar/LedgerMemberAvatar";
import { SettingsEntryButton } from "organisms/settings/SettingsEntryList/SettingsEntryList";
import type { LedgerPlaceholderMemberRowView } from "utils/ledgerMembers";

/**
 * 成员列表中的待邀请成员行：名字 + 右侧状态。管理者看到链接状态——已生成时显示
 * 「等待加入」，未生成（含撤销后）时显示「未生成链接」；其他成员拿不到邀请信息，
 * 只看到「待邀请」。
 */
export function LedgerPlaceholderMemberRow({
  canManage,
  isLast,
  onClick,
  row,
}: {
  canManage: boolean;
  isLast: boolean;
  onClick: () => void;
  row: LedgerPlaceholderMemberRowView;
}) {
  const { invite, placeholder } = row;
  const status = !canManage
    ? translate("placeholderMember.pendingLabel")
    : invite
      ? translate("placeholderMember.statusLinkPending")
      : translate("placeholderMember.statusNoLink");

  return (
    <SettingsEntryButton
      aria-label={translate("placeholderMember.rowAriaLabel", {
        name: placeholder.displayName,
        status,
      })}
      isLast={isLast}
      label={placeholder.displayName}
      leading={<LedgerMemberAvatar variant="placeholder" />}
      onClick={onClick}
      trailing={status}
      trailingTone={canManage && invite ? "action" : "secondary"}
    />
  );
}
