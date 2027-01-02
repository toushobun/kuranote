import {
  websiteIconErrorCodes,
  websiteIconErrorMessages,
} from "internal/shared/websiteIcon/errors";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

export const accountErrorCodes = {
  websiteUrlInvalid: websiteIconErrorCodes.websiteInvalid,
  balanceInvalid: "account_balance_invalid",
  cardLastDigitsInvalid: "account_card_last_digits_invalid",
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
  get [accountErrorCodes.balanceInvalid]() {
    return translate("accountErrors.accountError.balanceInvalid");
  },
  get [accountErrorCodes.cardLastDigitsInvalid]() {
    return translate("accountErrors.accountError.cardLastDigitsInvalid");
  },
  get [accountErrorCodes.adjustmentNoteInvalid]() {
    return translate("accountErrors.accountError.adjustmentNoteInvalid");
  },
  get [accountErrorCodes.accountInvalid]() {
    return translate("accountErrors.accountError.accountInvalid");
  },
  get [accountErrorCodes.accountNotFound]() {
    return translate("accountErrors.accountError.accountNotFound");
  },
  get [accountErrorCodes.archiveFailed]() {
    return translate("accountErrors.accountError.archiveFailed");
  },
  get [accountErrorCodes.authRequired]() {
    return sharedErrorMessages.authRequired;
  },
  get [accountErrorCodes.createFailed]() {
    return translate("accountErrors.accountError.createFailed");
  },
  get [accountErrorCodes.currencyInvalid]() {
    return translate("accountErrors.accountError.currencyInvalid");
  },
  get [accountErrorCodes.currencyLocked]() {
    return translate("accountErrors.accountError.currencyLocked");
  },
  get [accountErrorCodes.holderChanged]() {
    return translate("accountErrors.accountError.holderChanged");
  },
  get [accountErrorCodes.holderIdentityInvalid]() {
    return translate("accountErrors.accountError.holderIdentityInvalid");
  },
  get [accountErrorCodes.holderInvalid]() {
    return translate("accountErrors.accountError.holderInvalid");
  },
  get [accountErrorCodes.holderTooMany]() {
    return translate("accountErrors.accountError.holderTooMany");
  },
  get [accountErrorCodes.initialBalanceInvalid]() {
    return translate("accountErrors.accountError.initialBalanceInvalid");
  },
  get [accountErrorCodes.ledgerInvalid]() {
    return translate("accountErrors.accountError.ledgerInvalid");
  },
  get [accountErrorCodes.nameDuplicate]() {
    return translate("accountErrors.accountError.nameDuplicate");
  },
  get [accountErrorCodes.websiteUrlInvalid]() {
    return websiteIconErrorMessages.websiteInvalid;
  },
  get [accountErrorCodes.nameRequired]() {
    return translate("accountErrors.accountError.nameRequired");
  },
  get [accountErrorCodes.permissionDenied]() {
    return translate("accountErrors.accountError.permissionDenied");
  },
  get [accountErrorCodes.placeholderAlreadyClaimed]() {
    return translate("accountErrors.accountError.placeholderAlreadyClaimed");
  },
  get [accountErrorCodes.placeholderNotFound]() {
    return translate("accountErrors.accountError.placeholderNotFound");
  },
  get [accountErrorCodes.placeholderUnavailable]() {
    return translate("accountErrors.accountError.placeholderUnavailable");
  },
  get [accountErrorCodes.rateLoadFailed]() {
    return translate("accountErrors.accountError.rateLoadFailed");
  },
  get [accountErrorCodes.typeInvalid]() {
    return translate("accountErrors.accountError.typeInvalid");
  },
  get [accountErrorCodes.updateFailed]() {
    return translate("accountErrors.accountError.updateFailed");
  },
};

export const accountLoadErrorMessages = translatedMessages({
  holderUsersLoadFailed: "accountErrors.accountLoadError.holderUsersLoadFailed",
  holdersLoadFailed: "accountErrors.accountLoadError.holdersLoadFailed",
  ledgerLoadFailed: "accountErrors.accountLoadError.ledgerLoadFailed",
  listLoadFailed: "accountErrors.accountLoadError.listLoadFailed",
  lookupFailed: "accountErrors.accountLoadError.lookupFailed",
  memberDisplaySettingsLoadFailed:
    "accountErrors.accountLoadError.memberDisplaySettingsLoadFailed",
  memberRoleInvalid: "accountErrors.accountLoadError.memberRoleInvalid",
  membersLoadFailed: "accountErrors.accountLoadError.membersLoadFailed",
  summariesLoadFailed: "accountErrors.accountLoadError.summariesLoadFailed",
  transactionUsageLoadFailed:
    "accountErrors.accountLoadError.transactionUsageLoadFailed",
});
