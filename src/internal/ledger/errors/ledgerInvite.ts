import { translate } from "i18n/translate";

export const ledgerInviteErrorCodes = {
  acceptFailed: "accept_failed",
  authRequired: "auth_required",
  createFailed: "create_failed",
  inviteAlreadyRevoked: "invite_already_revoked",
  inviteInvalid: "invite_invalid",
  inviteMemberLinkFailed: "invite_member_link_failed",
  inviteMemberNameConflict: "invite_member_name_conflict",
  inviteRoleInvalid: "invite_role_invalid",
  inviteUsed: "invite_already_used",
  ledgerNotFound: "ledger_not_found",
  ledgerRequired: "ledger_required",
  loadFailed: "load_failed",
  permissionDenied: "permission_denied",
  placeholderAlreadyClaimed: "placeholder_already_claimed",
  placeholderClaimAccountNameConflict:
    "placeholder_claim_account_name_conflict",
  placeholderClaimExistingMember: "placeholder_claim_existing_member",
  placeholderInvitePending: "placeholder_invite_pending",
  placeholderNotFound: "placeholder_not_found",
  placeholderRequired: "placeholder_required",
  revokeFailed: "revoke_failed",
  userInactive: "user_inactive",
} as const;

export type LedgerInviteErrorCode =
  (typeof ledgerInviteErrorCodes)[keyof typeof ledgerInviteErrorCodes];

/**
 * 「邀请成员」第 2 步（生成链接）失败时的部分成功文案，唯一定义。
 * 带名字时让用户知道这一行已经在列表中，可以直接重新生成链接。
 */
export function getInviteMemberLinkFailedMessage(displayName?: string): string {
  return translate("ledgerInviteErrors.inviteMemberLinkFailed", {
    displayName: displayName ?? "",
    displayNamePresent: String(Boolean(displayName)),
  });
}

export const ledgerInviteErrorMessages: Record<LedgerInviteErrorCode, string> =
  {
    accept_failed: translate(
      "ledgerInviteErrors.ledgerInviteError.accept_failed",
    ),
    auth_required: translate(
      "ledgerInviteErrors.ledgerInviteError.auth_required",
    ),
    create_failed: translate(
      "ledgerInviteErrors.ledgerInviteError.create_failed",
    ),
    invite_already_revoked: translate(
      "ledgerInviteErrors.ledgerInviteError.invite_already_revoked",
    ),
    invite_already_used: translate(
      "ledgerInviteErrors.ledgerInviteError.invite_already_used",
    ),
    invite_invalid: translate(
      "ledgerInviteErrors.ledgerInviteError.invite_invalid",
    ),
    invite_member_link_failed: getInviteMemberLinkFailedMessage(),
    invite_member_name_conflict: translate(
      "ledgerInviteErrors.ledgerInviteError.invite_member_name_conflict",
    ),
    invite_role_invalid: translate(
      "ledgerInviteErrors.ledgerInviteError.invite_role_invalid",
    ),
    ledger_not_found: translate(
      "ledgerInviteErrors.ledgerInviteError.ledger_not_found",
    ),
    ledger_required: translate(
      "ledgerInviteErrors.ledgerInviteError.ledger_required",
    ),
    load_failed: translate("ledgerInviteErrors.ledgerInviteError.load_failed"),
    permission_denied: translate(
      "ledgerInviteErrors.ledgerInviteError.permission_denied",
    ),
    placeholder_already_claimed: translate(
      "ledgerInviteErrors.ledgerInviteError.placeholder_already_claimed",
    ),
    placeholder_claim_account_name_conflict: translate(
      "ledgerInviteErrors.ledgerInviteError.placeholder_claim_account_name_conflict",
    ),
    placeholder_claim_existing_member: translate(
      "ledgerInviteErrors.ledgerInviteError.placeholder_claim_existing_member",
    ),
    placeholder_invite_pending: translate(
      "ledgerInviteErrors.ledgerInviteError.placeholder_invite_pending",
    ),
    placeholder_not_found: translate(
      "ledgerInviteErrors.ledgerInviteError.placeholder_not_found",
    ),
    placeholder_required: translate(
      "ledgerInviteErrors.ledgerInviteError.placeholder_required",
    ),
    revoke_failed: translate(
      "ledgerInviteErrors.ledgerInviteError.revoke_failed",
    ),
    user_inactive: translate(
      "ledgerInviteErrors.ledgerInviteError.user_inactive",
    ),
  };

/** 邀请预览读取查询失败时的文案。 */
export const ledgerInvitePreviewErrorMessages = {
  loadFailed: translate(
    "ledgerInviteErrors.ledgerInvitePreviewError.loadFailed",
  ),
} as const;

/** 接受邀请请求 Schema 校验不通过时的文案。 */
export const ledgerInviteSchemaErrorMessages = {
  tokenInvalid: translate(
    "ledgerInviteErrors.ledgerInviteSchemaError.tokenInvalid",
  ),
} as const;
