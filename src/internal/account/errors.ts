import {
  websiteIconErrorCodes,
  websiteIconErrorMessages,
} from "internal/shared/websiteIcon/errors";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import { translate } from "i18n/translate";

export const accountErrorCodes = {
  websiteUrlInvalid: websiteIconErrorCodes.websiteInvalid,
  balanceInvalid: "account_balance_invalid",
  adjustmentNoteInvalid: "account_adjustment_note_invalid",
  accountInvalid: "account_invalid",
  accountNotFound: "account_not_found",
  archiveFailed: "archive_failed",
  authRequired: "auth_required",
  createFailed: "create_failed",
  currencyInvalid: "currency_invalid",
  currencyLocked: "account_currency_locked",
  holderChanged: "account_holder_changed",
  holderIdentityInvalid: "account_holder_identity_invalid",
  holderInvalid: "holder_invalid",
  holderTooMany: "holder_too_many",
  initialBalanceInvalid: "initial_balance_invalid",
  ledgerInvalid: "ledger_invalid",
  nameDuplicate: "account_name_duplicate",
  nameRequired: "name_required",
  permissionDenied: "permission_denied",
  placeholderAlreadyClaimed: "placeholder_already_claimed",
  placeholderNotFound: "placeholder_not_found",
  placeholderUnavailable: "placeholder_unavailable",
  rateLoadFailed: "account_rate_load_failed",
  typeInvalid: "type_invalid",
  updateFailed: "update_failed",
} as const;

export type AccountErrorCode =
  (typeof accountErrorCodes)[keyof typeof accountErrorCodes];

export const accountErrorMessages: Record<AccountErrorCode, string> = {
  [accountErrorCodes.balanceInvalid]: translate(
    "accountErrors.accountError.balanceInvalid",
  ),
  [accountErrorCodes.adjustmentNoteInvalid]: translate(
    "accountErrors.accountError.adjustmentNoteInvalid",
  ),
  [accountErrorCodes.accountInvalid]: translate(
    "accountErrors.accountError.accountInvalid",
  ),
  [accountErrorCodes.accountNotFound]: translate(
    "accountErrors.accountError.accountNotFound",
  ),
  [accountErrorCodes.archiveFailed]: translate(
    "accountErrors.accountError.archiveFailed",
  ),
  [accountErrorCodes.authRequired]: sharedErrorMessages.authRequired,
  [accountErrorCodes.createFailed]: translate(
    "accountErrors.accountError.createFailed",
  ),
  [accountErrorCodes.currencyInvalid]: translate(
    "accountErrors.accountError.currencyInvalid",
  ),
  [accountErrorCodes.currencyLocked]: translate(
    "accountErrors.accountError.currencyLocked",
  ),
  [accountErrorCodes.holderChanged]: translate(
    "accountErrors.accountError.holderChanged",
  ),
  [accountErrorCodes.holderIdentityInvalid]: translate(
    "accountErrors.accountError.holderIdentityInvalid",
  ),
  [accountErrorCodes.holderInvalid]: translate(
    "accountErrors.accountError.holderInvalid",
  ),
  [accountErrorCodes.holderTooMany]: translate(
    "accountErrors.accountError.holderTooMany",
  ),
  [accountErrorCodes.initialBalanceInvalid]: translate(
    "accountErrors.accountError.initialBalanceInvalid",
  ),
  [accountErrorCodes.ledgerInvalid]: translate(
    "accountErrors.accountError.ledgerInvalid",
  ),
  [accountErrorCodes.nameDuplicate]: translate(
    "accountErrors.accountError.nameDuplicate",
  ),
  [accountErrorCodes.websiteUrlInvalid]:
    websiteIconErrorMessages.websiteInvalid,
  [accountErrorCodes.nameRequired]: translate(
    "accountErrors.accountError.nameRequired",
  ),
  [accountErrorCodes.permissionDenied]: translate(
    "accountErrors.accountError.permissionDenied",
  ),
  [accountErrorCodes.placeholderAlreadyClaimed]: translate(
    "accountErrors.accountError.placeholderAlreadyClaimed",
  ),
  [accountErrorCodes.placeholderNotFound]: translate(
    "accountErrors.accountError.placeholderNotFound",
  ),
  [accountErrorCodes.placeholderUnavailable]: translate(
    "accountErrors.accountError.placeholderUnavailable",
  ),
  [accountErrorCodes.rateLoadFailed]: translate(
    "accountErrors.accountError.rateLoadFailed",
  ),
  [accountErrorCodes.typeInvalid]: translate(
    "accountErrors.accountError.typeInvalid",
  ),
  [accountErrorCodes.updateFailed]: translate(
    "accountErrors.accountError.updateFailed",
  ),
};

export const accountLoadErrorMessages = {
  holderUsersLoadFailed: translate(
    "accountErrors.accountLoadError.holderUsersLoadFailed",
  ),
  holdersLoadFailed: translate(
    "accountErrors.accountLoadError.holdersLoadFailed",
  ),
  ledgerLoadFailed: translate(
    "accountErrors.accountLoadError.ledgerLoadFailed",
  ),
  listLoadFailed: translate("accountErrors.accountLoadError.listLoadFailed"),
  lookupFailed: translate("accountErrors.accountLoadError.lookupFailed"),
  memberDisplaySettingsLoadFailed: translate(
    "accountErrors.accountLoadError.memberDisplaySettingsLoadFailed",
  ),
  memberRoleInvalid: translate(
    "accountErrors.accountLoadError.memberRoleInvalid",
  ),
  membersLoadFailed: translate(
    "accountErrors.accountLoadError.membersLoadFailed",
  ),
  summariesLoadFailed: translate(
    "accountErrors.accountLoadError.summariesLoadFailed",
  ),
  transactionUsageLoadFailed: translate(
    "accountErrors.accountLoadError.transactionUsageLoadFailed",
  ),
} as const;
