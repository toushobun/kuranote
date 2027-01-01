import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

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
    get accept_failed() {
      return translate("ledgerInviteErrors.ledgerInviteError.accept_failed");
    },
    get auth_required() {
      return translate("ledgerInviteErrors.ledgerInviteError.auth_required");
    },
    get create_failed() {
      return translate("ledgerInviteErrors.ledgerInviteError.create_failed");
    },
    get invite_already_revoked() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.invite_already_revoked",
      );
    },
    get invite_already_used() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.invite_already_used",
      );
    },
    get invite_invalid() {
      return translate("ledgerInviteErrors.ledgerInviteError.invite_invalid");
    },
    get invite_member_link_failed() {
      return getInviteMemberLinkFailedMessage();
    },
    get invite_member_name_conflict() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.invite_member_name_conflict",
      );
    },
    get invite_role_invalid() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.invite_role_invalid",
      );
    },
    get ledger_not_found() {
      return translate("ledgerInviteErrors.ledgerInviteError.ledger_not_found");
    },
    get ledger_required() {
      return translate("ledgerInviteErrors.ledgerInviteError.ledger_required");
    },
    get load_failed() {
      return translate("ledgerInviteErrors.ledgerInviteError.load_failed");
    },
    get permission_denied() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.permission_denied",
      );
    },
    get placeholder_already_claimed() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.placeholder_already_claimed",
      );
    },
    get placeholder_claim_account_name_conflict() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.placeholder_claim_account_name_conflict",
      );
    },
    get placeholder_claim_existing_member() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.placeholder_claim_existing_member",
      );
    },
    get placeholder_invite_pending() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.placeholder_invite_pending",
      );
    },
    get placeholder_not_found() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.placeholder_not_found",
      );
    },
    get placeholder_required() {
      return translate(
        "ledgerInviteErrors.ledgerInviteError.placeholder_required",
      );
    },
    get revoke_failed() {
      return translate("ledgerInviteErrors.ledgerInviteError.revoke_failed");
    },
    get user_inactive() {
      return translate("ledgerInviteErrors.ledgerInviteError.user_inactive");
    },
  };

/** 邀请预览读取查询失败时的文案。 */
export const ledgerInvitePreviewErrorMessages = translatedMessages({
  loadFailed: "ledgerInviteErrors.ledgerInvitePreviewError.loadFailed",
});

/** 接受邀请请求 Schema 校验不通过时的文案。 */
export const ledgerInviteSchemaErrorMessages = translatedMessages({
  tokenInvalid: "ledgerInviteErrors.ledgerInviteSchemaError.tokenInvalid",
});
