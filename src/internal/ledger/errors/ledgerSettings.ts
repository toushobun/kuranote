import {
  ledgerCreateErrorCodes,
  ledgerCreateErrorMessages,
} from "internal/ledger/errors/ledgerCreate";
import {
  ledgerPlaceholderMemberErrorCodes,
  ledgerPlaceholderMemberErrorMessages,
} from "internal/ledger/errors/ledgerPlaceholderMember";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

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
  get [ledgerSettingsErrorCodes.deleteForbidden]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.deleteForbidden",
    );
  },
  get [ledgerSettingsErrorCodes.deleteNotCompleted]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.deleteNotCompleted",
    );
  },
  get [ledgerSettingsErrorCodes.deleteNameMismatch]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.deleteNameMismatch",
    );
  },
  get [ledgerSettingsErrorCodes.deleteFailed]() {
    return translate("ledgerSettingsErrors.ledgerSettingsError.deleteFailed");
  },
  get [ledgerSettingsErrorCodes.deleteImpactFailed]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.deleteImpactFailed",
    );
  },
  get [ledgerSettingsErrorCodes.authRequired]() {
    return ledgerCreateErrorMessages[ledgerCreateErrorCodes.authRequired];
  },
  get [ledgerSettingsErrorCodes.currencyInvalid]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.currencyInvalid",
    );
  },
  get [ledgerSettingsErrorCodes.displayColorInvalid]() {
    return ledgerCreateErrorMessages[
      ledgerCreateErrorCodes.displayColorInvalid
    ];
  },
  get [ledgerSettingsErrorCodes.displayNamePlaceholderConflict]() {
    return ledgerPlaceholderMemberErrorMessages[
      ledgerPlaceholderMemberErrorCodes.placeholderNameConflict
    ];
  },
  get [ledgerSettingsErrorCodes.displayNameRequired]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.displayNameRequired",
    );
  },
  get [ledgerSettingsErrorCodes.displayNameTooLong]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.displayNameTooLong",
    );
  },
  get [ledgerSettingsErrorCodes.ledgerInvalid]() {
    return translate("ledgerSettingsErrors.ledgerSettingsError.ledgerInvalid");
  },
  get [ledgerSettingsErrorCodes.memberInvalid]() {
    return translate("ledgerSettingsErrors.ledgerSettingsError.memberInvalid");
  },
  get [ledgerSettingsErrorCodes.multiAccountPaymentHasRecords]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.multiAccountPaymentHasRecords",
    );
  },
  get [ledgerSettingsErrorCodes.nameRequired]() {
    return ledgerCreateErrorMessages[ledgerCreateErrorCodes.nameRequired];
  },
  get [ledgerSettingsErrorCodes.nameTooLong]() {
    return ledgerCreateErrorMessages[ledgerCreateErrorCodes.nameTooLong];
  },
  get [ledgerSettingsErrorCodes.permissionDenied]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.permissionDenied",
    );
  },
  get [ledgerSettingsErrorCodes.roleInvalid]() {
    return translate("ledgerSettingsErrors.ledgerSettingsError.roleInvalid");
  },
  get [ledgerSettingsErrorCodes.specialStatusHasActiveItems]() {
    return translate(
      "ledgerSettingsErrors.ledgerSettingsError.specialStatusHasActiveItems",
    );
  },
  get [ledgerSettingsErrorCodes.updateFailed]() {
    return translate("ledgerSettingsErrors.ledgerSettingsError.updateFailed");
  },
};

/** 账本设置与成员读取查询失败时的文案。 */
export const ledgerSettingsLoadErrorMessages = translatedMessages({
  ledgerLoadFailed:
    "ledgerSettingsErrors.ledgerSettingsLoadError.ledgerLoadFailed",
  memberDisplaySettingsLoadFailed:
    "ledgerSettingsErrors.ledgerSettingsLoadError.memberDisplaySettingsLoadFailed",
  memberProfilesLoadFailed:
    "ledgerSettingsErrors.ledgerSettingsLoadError.memberProfilesLoadFailed",
  memberRoleInvalid:
    "ledgerSettingsErrors.ledgerSettingsLoadError.memberRoleInvalid",
  memberRoleLoadFailed:
    "ledgerSettingsErrors.ledgerSettingsLoadError.memberRoleLoadFailed",
  membersLoadFailed:
    "ledgerSettingsErrors.ledgerSettingsLoadError.membersLoadFailed",
});

/** 账本设置写入查询失败时的文案。 */
export const ledgerSettingsWriteErrorMessages = translatedMessages({
  baseSettingsUpdateFailed:
    "ledgerSettingsErrors.ledgerSettingsWriteError.baseSettingsUpdateFailed",
  memberSettingsUpdateFailed:
    "ledgerSettingsErrors.ledgerSettingsWriteError.memberSettingsUpdateFailed",
});
