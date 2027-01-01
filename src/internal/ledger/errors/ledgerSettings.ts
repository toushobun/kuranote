import {
  ledgerCreateErrorCodes,
  ledgerCreateErrorMessages,
} from "internal/ledger/errors/ledgerCreate";
import {
  ledgerPlaceholderMemberErrorCodes,
  ledgerPlaceholderMemberErrorMessages,
} from "internal/ledger/errors/ledgerPlaceholderMember";
import { translate } from "i18n/translate";

export const ledgerSettingsErrorCodes = {
  deleteForbidden: "ledger_delete_forbidden",
  deleteNotCompleted: "ledger_delete_not_completed",
  deleteNameMismatch: "ledger_delete_name_mismatch",
  deleteFailed: "ledger_delete_failed",
  deleteImpactFailed: "ledger_delete_impact_failed",
  authRequired: "auth_required",
  currencyInvalid: "currency_invalid",
  displayColorInvalid: "display_color_invalid",
  displayNamePlaceholderConflict: "display_name_placeholder_conflict",
  displayNameRequired: "display_name_required",
  displayNameTooLong: "display_name_too_long",
  ledgerInvalid: "ledger_invalid",
  memberInvalid: "member_invalid",
  multiAccountPaymentHasRecords: "multi_account_payment_has_records",
  nameRequired: "name_required",
  nameTooLong: "name_too_long",
  permissionDenied: "permission_denied",
  roleInvalid: "role_invalid",
  specialStatusHasActiveItems: "special_status_has_active_items",
  updateFailed: "update_failed",
} as const;

export type LedgerSettingsErrorCode =
  (typeof ledgerSettingsErrorCodes)[keyof typeof ledgerSettingsErrorCodes];

export const ledgerSettingsErrorMessages: Record<
  LedgerSettingsErrorCode,
  string
> = {
  [ledgerSettingsErrorCodes.deleteForbidden]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.deleteForbidden",
  ),
  [ledgerSettingsErrorCodes.deleteNotCompleted]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.deleteNotCompleted",
  ),
  [ledgerSettingsErrorCodes.deleteNameMismatch]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.deleteNameMismatch",
  ),
  [ledgerSettingsErrorCodes.deleteFailed]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.deleteFailed",
  ),
  [ledgerSettingsErrorCodes.deleteImpactFailed]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.deleteImpactFailed",
  ),
  [ledgerSettingsErrorCodes.authRequired]:
    ledgerCreateErrorMessages[ledgerCreateErrorCodes.authRequired],
  [ledgerSettingsErrorCodes.currencyInvalid]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.currencyInvalid",
  ),
  [ledgerSettingsErrorCodes.displayColorInvalid]:
    ledgerCreateErrorMessages[ledgerCreateErrorCodes.displayColorInvalid],
  [ledgerSettingsErrorCodes.displayNamePlaceholderConflict]:
    ledgerPlaceholderMemberErrorMessages[
      ledgerPlaceholderMemberErrorCodes.placeholderNameConflict
    ],
  [ledgerSettingsErrorCodes.displayNameRequired]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.displayNameRequired",
  ),
  [ledgerSettingsErrorCodes.displayNameTooLong]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.displayNameTooLong",
  ),
  [ledgerSettingsErrorCodes.ledgerInvalid]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.ledgerInvalid",
  ),
  [ledgerSettingsErrorCodes.memberInvalid]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.memberInvalid",
  ),
  [ledgerSettingsErrorCodes.multiAccountPaymentHasRecords]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.multiAccountPaymentHasRecords",
  ),
  [ledgerSettingsErrorCodes.nameRequired]:
    ledgerCreateErrorMessages[ledgerCreateErrorCodes.nameRequired],
  [ledgerSettingsErrorCodes.nameTooLong]:
    ledgerCreateErrorMessages[ledgerCreateErrorCodes.nameTooLong],
  [ledgerSettingsErrorCodes.permissionDenied]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.permissionDenied",
  ),
  [ledgerSettingsErrorCodes.roleInvalid]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.roleInvalid",
  ),
  [ledgerSettingsErrorCodes.specialStatusHasActiveItems]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.specialStatusHasActiveItems",
  ),
  [ledgerSettingsErrorCodes.updateFailed]: translate(
    "ledgerSettingsErrors.ledgerSettingsError.updateFailed",
  ),
};

/** 账本设置与成员读取查询失败时的文案。 */
export const ledgerSettingsLoadErrorMessages = {
  ledgerLoadFailed: translate(
    "ledgerSettingsErrors.ledgerSettingsLoadError.ledgerLoadFailed",
  ),
  memberDisplaySettingsLoadFailed: translate(
    "ledgerSettingsErrors.ledgerSettingsLoadError.memberDisplaySettingsLoadFailed",
  ),
  memberProfilesLoadFailed: translate(
    "ledgerSettingsErrors.ledgerSettingsLoadError.memberProfilesLoadFailed",
  ),
  memberRoleInvalid: translate(
    "ledgerSettingsErrors.ledgerSettingsLoadError.memberRoleInvalid",
  ),
  memberRoleLoadFailed: translate(
    "ledgerSettingsErrors.ledgerSettingsLoadError.memberRoleLoadFailed",
  ),
  membersLoadFailed: translate(
    "ledgerSettingsErrors.ledgerSettingsLoadError.membersLoadFailed",
  ),
} as const;

/** 账本设置写入查询失败时的文案。 */
export const ledgerSettingsWriteErrorMessages = {
  baseSettingsUpdateFailed: translate(
    "ledgerSettingsErrors.ledgerSettingsWriteError.baseSettingsUpdateFailed",
  ),
  memberSettingsUpdateFailed: translate(
    "ledgerSettingsErrors.ledgerSettingsWriteError.memberSettingsUpdateFailed",
  ),
} as const;
