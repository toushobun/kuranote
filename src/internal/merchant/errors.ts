import { merchantNoteMaxLength } from "config/merchantLimits";
import {
  websiteIconErrorCodes,
  websiteIconErrorMessages,
} from "internal/shared/websiteIcon/errors";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import { translate } from "i18n/translate";

export const merchantErrorCodes = {
  aliasDuplicate: "alias_duplicate",
  aliasInvalid: "alias_invalid",
  aliasTooLong: "alias_too_long",
  archiveFailed: "archive_failed",
  authRequired: "auth_required",
  createFailed: "create_failed",
  ledgerInvalid: "ledger_invalid",
  merchantAliasListFailed: "merchant_alias_list_failed",
  merchantAliasReadFailed: "merchant_alias_read_failed",
  merchantIconFetchFailed: websiteIconErrorCodes.fetchFailed,
  merchantIconRedirectInvalid: websiteIconErrorCodes.redirectInvalid,
  merchantInvalid: "merchant_invalid",
  merchantListFailed: "merchant_list_failed",
  merchantMergeFailed: "merchant_merge_failed",
  merchantMergeInvalid: "merchant_merge_invalid",
  merchantMergeNameInvalid: "merchant_merge_name_invalid",
  merchantMergeNoteTooLong: "merchant_merge_note_too_long",
  merchantMergeOptionsLoadFailed: "merchant_merge_options_load_failed",
  merchantReadFailed: "merchant_read_failed",
  merchantTagArchiveFailed: "merchant_tag_archive_failed",
  merchantTagCreateFailed: "merchant_tag_create_failed",
  merchantTagIconInvalid: "merchant_tag_icon_invalid",
  merchantTagInvalid: "merchant_tag_invalid",
  merchantTagListFailed: "merchant_tag_list_failed",
  merchantTagNameRequired: "merchant_tag_name_required",
  merchantTagNameTooLong: "merchant_tag_name_too_long",
  merchantOrderInvalid: "merchant_order_invalid",
  merchantTagOrderInvalid: "merchant_tag_order_invalid",
  merchantReorderFailed: "merchant_reorder_failed",
  merchantTagReorderFailed: "merchant_tag_reorder_failed",
  merchantSetInvalid: "merchant_set_invalid",
  merchantTagSetInvalid: "merchant_tag_set_invalid",
  merchantTagUpdateFailed: "merchant_tag_update_failed",
  merchantPresetInvalid: "merchant_preset_invalid",
  merchantPresetAddFailed: "merchant_preset_add_failed",
  merchantPresetLoadFailed: "merchant_preset_load_failed",
  nameDuplicate: "name_duplicate",
  nameRequired: "name_required",
  nameTooLong: "name_too_long",
  noteTooLong: "note_too_long",
  permissionDenied: "permission_denied",
  updateFailed: "update_failed",
  websiteUrlInvalid: websiteIconErrorCodes.websiteInvalid,
} as const;

export type MerchantErrorCode =
  (typeof merchantErrorCodes)[keyof typeof merchantErrorCodes];

export type MerchantValidationErrorCode =
  | typeof merchantErrorCodes.merchantPresetInvalid
  | typeof merchantErrorCodes.aliasInvalid
  | typeof merchantErrorCodes.aliasTooLong
  | typeof merchantErrorCodes.merchantInvalid
  | typeof merchantErrorCodes.merchantMergeInvalid
  | typeof merchantErrorCodes.merchantMergeNameInvalid
  | typeof merchantErrorCodes.merchantTagIconInvalid
  | typeof merchantErrorCodes.merchantTagInvalid
  | typeof merchantErrorCodes.merchantTagNameRequired
  | typeof merchantErrorCodes.merchantTagNameTooLong
  | typeof merchantErrorCodes.merchantOrderInvalid
  | typeof merchantErrorCodes.merchantTagOrderInvalid
  | typeof merchantErrorCodes.nameRequired
  | typeof merchantErrorCodes.nameTooLong
  | typeof merchantErrorCodes.noteTooLong
  | typeof merchantErrorCodes.websiteUrlInvalid;

export type MerchantActionErrorCode =
  | typeof merchantErrorCodes.merchantPresetLoadFailed
  | typeof merchantErrorCodes.merchantPresetAddFailed
  | MerchantValidationErrorCode
  | typeof merchantErrorCodes.aliasDuplicate
  | typeof merchantErrorCodes.archiveFailed
  | typeof merchantErrorCodes.authRequired
  | typeof merchantErrorCodes.createFailed
  | typeof merchantErrorCodes.ledgerInvalid
  | typeof merchantErrorCodes.merchantIconFetchFailed
  | typeof merchantErrorCodes.merchantIconRedirectInvalid
  | typeof merchantErrorCodes.merchantMergeFailed
  | typeof merchantErrorCodes.merchantMergeNoteTooLong
  | typeof merchantErrorCodes.merchantMergeOptionsLoadFailed
  | typeof merchantErrorCodes.merchantTagArchiveFailed
  | typeof merchantErrorCodes.merchantTagCreateFailed
  | typeof merchantErrorCodes.merchantReorderFailed
  | typeof merchantErrorCodes.merchantTagReorderFailed
  | typeof merchantErrorCodes.merchantSetInvalid
  | typeof merchantErrorCodes.merchantTagSetInvalid
  | typeof merchantErrorCodes.merchantTagUpdateFailed
  | typeof merchantErrorCodes.permissionDenied
  | typeof merchantErrorCodes.updateFailed;

const merchantActionErrorCodeSet = new Set<string>([
  merchantErrorCodes.merchantPresetInvalid,
  merchantErrorCodes.merchantPresetAddFailed,
  merchantErrorCodes.merchantPresetLoadFailed,
  merchantErrorCodes.aliasInvalid,
  merchantErrorCodes.aliasDuplicate,
  merchantErrorCodes.aliasTooLong,
  merchantErrorCodes.archiveFailed,
  merchantErrorCodes.authRequired,
  merchantErrorCodes.createFailed,
  merchantErrorCodes.ledgerInvalid,
  merchantErrorCodes.merchantInvalid,
  merchantErrorCodes.merchantIconFetchFailed,
  merchantErrorCodes.merchantIconRedirectInvalid,
  merchantErrorCodes.merchantMergeFailed,
  merchantErrorCodes.merchantMergeInvalid,
  merchantErrorCodes.merchantMergeNameInvalid,
  merchantErrorCodes.merchantMergeNoteTooLong,
  merchantErrorCodes.merchantMergeOptionsLoadFailed,
  merchantErrorCodes.merchantTagArchiveFailed,
  merchantErrorCodes.merchantTagCreateFailed,
  merchantErrorCodes.merchantTagIconInvalid,
  merchantErrorCodes.merchantTagInvalid,
  merchantErrorCodes.merchantTagNameRequired,
  merchantErrorCodes.merchantTagNameTooLong,
  merchantErrorCodes.merchantOrderInvalid,
  merchantErrorCodes.merchantTagOrderInvalid,
  merchantErrorCodes.merchantReorderFailed,
  merchantErrorCodes.merchantTagReorderFailed,
  merchantErrorCodes.merchantSetInvalid,
  merchantErrorCodes.merchantTagSetInvalid,
  merchantErrorCodes.merchantTagUpdateFailed,
  merchantErrorCodes.nameDuplicate,
  merchantErrorCodes.nameRequired,
  merchantErrorCodes.nameTooLong,
  merchantErrorCodes.noteTooLong,
  merchantErrorCodes.permissionDenied,
  merchantErrorCodes.updateFailed,
  merchantErrorCodes.websiteUrlInvalid,
]);

export const merchantErrorMessages: Record<MerchantErrorCode, string> = {
  [merchantErrorCodes.merchantPresetInvalid]: translate(
    "merchantErrors.merchantError.merchantPresetInvalid",
  ),
  [merchantErrorCodes.merchantPresetLoadFailed]: translate(
    "merchantErrors.merchantError.merchantPresetLoadFailed",
  ),
  [merchantErrorCodes.merchantPresetAddFailed]: translate(
    "merchantErrors.merchantError.merchantPresetAddFailed",
  ),
  [merchantErrorCodes.aliasDuplicate]: translate(
    "merchantErrors.merchantError.aliasDuplicate",
  ),
  [merchantErrorCodes.aliasInvalid]: translate(
    "merchantErrors.merchantError.aliasInvalid",
  ),
  [merchantErrorCodes.aliasTooLong]: translate(
    "merchantErrors.merchantError.aliasTooLong",
  ),
  [merchantErrorCodes.archiveFailed]: translate(
    "merchantErrors.merchantError.archiveFailed",
  ),
  [merchantErrorCodes.authRequired]: sharedErrorMessages.authRequired,
  [merchantErrorCodes.createFailed]: translate(
    "merchantErrors.merchantError.createFailed",
  ),
  [merchantErrorCodes.ledgerInvalid]: translate(
    "merchantErrors.merchantError.ledgerInvalid",
  ),
  [merchantErrorCodes.merchantAliasListFailed]: translate(
    "merchantErrors.merchantError.merchantAliasListFailed",
  ),
  [merchantErrorCodes.merchantAliasReadFailed]: translate(
    "merchantErrors.merchantError.merchantAliasReadFailed",
  ),
  [merchantErrorCodes.merchantIconFetchFailed]:
    websiteIconErrorMessages.fetchFailed,
  [merchantErrorCodes.merchantIconRedirectInvalid]:
    websiteIconErrorMessages.redirectInvalid,
  [merchantErrorCodes.merchantInvalid]: translate(
    "merchantErrors.merchantError.merchantInvalid",
  ),
  [merchantErrorCodes.merchantListFailed]: translate(
    "merchantErrors.merchantError.merchantListFailed",
  ),
  [merchantErrorCodes.merchantMergeFailed]: translate(
    "merchantErrors.merchantError.merchantMergeFailed",
  ),
  [merchantErrorCodes.merchantMergeInvalid]: translate(
    "merchantErrors.merchantError.merchantMergeInvalid",
  ),
  [merchantErrorCodes.merchantMergeNameInvalid]: translate(
    "merchantErrors.merchantError.merchantMergeNameInvalid",
  ),
  [merchantErrorCodes.merchantMergeNoteTooLong]: translate(
    "merchantErrors.merchantError.merchantMergeNoteTooLong",
    { merchantNoteMaxLength: String(merchantNoteMaxLength) },
  ),
  [merchantErrorCodes.merchantMergeOptionsLoadFailed]: translate(
    "merchantErrors.merchantError.merchantMergeOptionsLoadFailed",
  ),
  [merchantErrorCodes.merchantReadFailed]: translate(
    "merchantErrors.merchantError.merchantReadFailed",
  ),
  [merchantErrorCodes.merchantTagArchiveFailed]: translate(
    "merchantErrors.merchantError.merchantTagArchiveFailed",
  ),
  [merchantErrorCodes.merchantTagCreateFailed]: translate(
    "merchantErrors.merchantError.merchantTagCreateFailed",
  ),
  [merchantErrorCodes.merchantTagIconInvalid]: translate(
    "merchantErrors.merchantError.merchantTagIconInvalid",
  ),
  [merchantErrorCodes.merchantTagInvalid]: translate(
    "merchantErrors.merchantError.merchantTagInvalid",
  ),
  [merchantErrorCodes.merchantTagListFailed]: translate(
    "merchantErrors.merchantError.merchantTagListFailed",
  ),
  [merchantErrorCodes.merchantTagNameRequired]: translate(
    "merchantErrors.merchantError.merchantTagNameRequired",
  ),
  [merchantErrorCodes.merchantTagNameTooLong]: translate(
    "merchantErrors.merchantError.merchantTagNameTooLong",
  ),
  [merchantErrorCodes.merchantOrderInvalid]: translate(
    "merchantErrors.merchantError.merchantOrderInvalid",
  ),
  [merchantErrorCodes.merchantTagOrderInvalid]: translate(
    "merchantErrors.merchantError.merchantTagOrderInvalid",
  ),
  [merchantErrorCodes.merchantReorderFailed]: translate(
    "merchantErrors.merchantError.merchantReorderFailed",
  ),
  [merchantErrorCodes.merchantTagReorderFailed]: translate(
    "merchantErrors.merchantError.merchantTagReorderFailed",
  ),
  [merchantErrorCodes.merchantSetInvalid]: translate(
    "merchantErrors.merchantError.merchantSetInvalid",
  ),
  [merchantErrorCodes.merchantTagSetInvalid]: translate(
    "merchantErrors.merchantError.merchantTagSetInvalid",
  ),
  [merchantErrorCodes.merchantTagUpdateFailed]: translate(
    "merchantErrors.merchantError.merchantTagUpdateFailed",
  ),
  [merchantErrorCodes.nameDuplicate]: translate(
    "merchantErrors.merchantError.nameDuplicate",
  ),
  [merchantErrorCodes.nameRequired]: translate(
    "merchantErrors.merchantError.nameRequired",
  ),
  [merchantErrorCodes.nameTooLong]: translate(
    "merchantErrors.merchantError.nameTooLong",
  ),
  [merchantErrorCodes.noteTooLong]: translate(
    "merchantErrors.merchantError.noteTooLong",
    { merchantNoteMaxLength: String(merchantNoteMaxLength) },
  ),
  [merchantErrorCodes.permissionDenied]: translate(
    "merchantErrors.merchantError.permissionDenied",
  ),
  [merchantErrorCodes.updateFailed]: translate(
    "merchantErrors.merchantError.updateFailed",
  ),
  [merchantErrorCodes.websiteUrlInvalid]:
    websiteIconErrorMessages.websiteInvalid,
};

export function isMerchantActionErrorCode(
  value: string,
): value is MerchantActionErrorCode {
  return merchantActionErrorCodeSet.has(value);
}

export function getMerchantErrorMessage(error: MerchantErrorCode) {
  return merchantErrorMessages[error];
}

/** 商家读取查询失败时的文案。 */
export const merchantLoadErrorMessages = {
  listLoadFailed: translate("merchantErrors.merchantLoadError.listLoadFailed"),
  loadFailed: translate("merchantErrors.merchantLoadError.loadFailed"),
} as const;

/** 商家写入查询失败时的文案。 */
export const merchantWriteErrorMessages = {
  createFailed: translate("merchantErrors.merchantWriteError.createFailed"),
  updateFailed: translate("merchantErrors.merchantWriteError.updateFailed"),
} as const;
