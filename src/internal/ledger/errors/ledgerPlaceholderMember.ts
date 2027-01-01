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
  get auth_required() {
    return ledgerInviteErrorMessages[ledgerInviteErrorCodes.authRequired];
  },
  get ledger_not_found() {
    return ledgerInviteErrorMessages[ledgerInviteErrorCodes.ledgerNotFound];
  },
  get permission_denied() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.permission_denied",
    );
  },
  get placeholder_already_claimed() {
    return ledgerInviteErrorMessages[
      ledgerInviteErrorCodes.placeholderAlreadyClaimed
    ];
  },
  get placeholder_create_failed() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_create_failed",
    );
  },
  get placeholder_delete_failed() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_delete_failed",
    );
  },
  get placeholder_in_use() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_in_use",
    );
  },
  get placeholder_load_failed() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_load_failed",
    );
  },
  get placeholder_name_conflict() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_name_conflict",
    );
  },
  get placeholder_name_invalid() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_name_invalid",
    );
  },
  get placeholder_name_member_conflict() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_name_member_conflict",
    );
  },
  get placeholder_name_too_long() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_name_too_long",
    );
  },
  get placeholder_not_found() {
    return ledgerInviteErrorMessages[
      ledgerInviteErrorCodes.placeholderNotFound
    ];
  },
  get placeholder_rename_failed() {
    return translate(
      "ledgerPlaceholderMemberErrors.ledgerPlaceholderMemberError.placeholder_rename_failed",
    );
  },
};
