import {
  ledgerInviteErrorCodes,
  ledgerInviteErrorMessages,
} from "internal/ledger/errors/ledgerInvite";
import { translate } from "i18n/translate";

/**
 * 占位成员管理流程的错误码。placeholder_not_found、placeholder_already_claimed、
 * auth_required、ledger_not_found 与邀请流程语义完全相同，权威文案保留在
 * `errors/ledgerInvite.ts`，这里只引用，不复制文案。
 */
export const ledgerPlaceholderMemberErrorCodes = {
  authRequired: ledgerInviteErrorCodes.authRequired,
  createFailed: "placeholder_create_failed",
  deleteFailed: "placeholder_delete_failed",
  ledgerNotFound: ledgerInviteErrorCodes.ledgerNotFound,
  loadFailed: "placeholder_load_failed",
  permissionDenied: "permission_denied",
  placeholderAlreadyClaimed: ledgerInviteErrorCodes.placeholderAlreadyClaimed,
  placeholderInUse: "placeholder_in_use",
  placeholderNameConflict: "placeholder_name_conflict",
  placeholderNameInvalid: "placeholder_name_invalid",
  placeholderNameMemberConflict: "placeholder_name_member_conflict",
  placeholderNameTooLong: "placeholder_name_too_long",
  placeholderNotFound: ledgerInviteErrorCodes.placeholderNotFound,
  renameFailed: "placeholder_rename_failed",
} as const;

export type LedgerPlaceholderMemberErrorCode =
  (typeof ledgerPlaceholderMemberErrorCodes)[keyof typeof ledgerPlaceholderMemberErrorCodes];

export const ledgerPlaceholderMemberErrorMessages: Record<
  LedgerPlaceholderMemberErrorCode,
  string
> = {
  auth_required: ledgerInviteErrorMessages[ledgerInviteErrorCodes.authRequired],
  ledger_not_found:
    ledgerInviteErrorMessages[ledgerInviteErrorCodes.ledgerNotFound],
  permission_denied: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.permission_denied",
  ),
  placeholder_already_claimed:
    ledgerInviteErrorMessages[ledgerInviteErrorCodes.placeholderAlreadyClaimed],
  placeholder_create_failed: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_create_failed",
  ),
  placeholder_delete_failed: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_delete_failed",
  ),
  placeholder_in_use: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_in_use",
  ),
  placeholder_load_failed: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_load_failed",
  ),
  placeholder_name_conflict: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_name_conflict",
  ),
  placeholder_name_invalid: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_name_invalid",
  ),
  placeholder_name_member_conflict: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_name_member_conflict",
  ),
  placeholder_name_too_long: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_name_too_long",
  ),
  placeholder_not_found:
    ledgerInviteErrorMessages[ledgerInviteErrorCodes.placeholderNotFound],
  placeholder_rename_failed: translate(
    "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_rename_failed",
  ),
};
