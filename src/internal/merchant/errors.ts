import { merchantNoteMaxLength } from "config/merchantLimits";
import {
  websiteIconErrorCodes,
  websiteIconErrorMessages,
} from "internal/shared/websiteIcon/errors";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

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
  get [merchantErrorCodes.merchantPresetInvalid]() {
    return translate("merchantErrors.merchantError.merchantPresetInvalid");
  },
  get [merchantErrorCodes.merchantPresetLoadFailed]() {
    return translate("merchantErrors.merchantError.merchantPresetLoadFailed");
  },
  get [merchantErrorCodes.merchantPresetAddFailed]() {
    return translate("merchantErrors.merchantError.merchantPresetAddFailed");
  },
  get [merchantErrorCodes.aliasDuplicate]() {
    return translate("merchantErrors.merchantError.aliasDuplicate");
  },
  get [merchantErrorCodes.aliasInvalid]() {
    return translate("merchantErrors.merchantError.aliasInvalid");
  },
  get [merchantErrorCodes.aliasTooLong]() {
    return translate("merchantErrors.merchantError.aliasTooLong");
  },
  get [merchantErrorCodes.archiveFailed]() {
    return translate("merchantErrors.merchantError.archiveFailed");
  },
  get [merchantErrorCodes.authRequired]() {
    return sharedErrorMessages.authRequired;
  },
  get [merchantErrorCodes.createFailed]() {
    return translate("merchantErrors.merchantError.createFailed");
  },
  get [merchantErrorCodes.ledgerInvalid]() {
    return translate("merchantErrors.merchantError.ledgerInvalid");
  },
  get [merchantErrorCodes.merchantAliasListFailed]() {
    return translate("merchantErrors.merchantError.merchantAliasListFailed");
  },
  get [merchantErrorCodes.merchantAliasReadFailed]() {
    return translate("merchantErrors.merchantError.merchantAliasReadFailed");
  },
  get [merchantErrorCodes.merchantIconFetchFailed]() {
    return websiteIconErrorMessages.fetchFailed;
  },
  get [merchantErrorCodes.merchantIconRedirectInvalid]() {
    return websiteIconErrorMessages.redirectInvalid;
  },
  get [merchantErrorCodes.merchantInvalid]() {
    return translate("merchantErrors.merchantError.merchantInvalid");
  },
  get [merchantErrorCodes.merchantListFailed]() {
    return translate("merchantErrors.merchantError.merchantListFailed");
  },
  get [merchantErrorCodes.merchantMergeFailed]() {
    return translate("merchantErrors.merchantError.merchantMergeFailed");
  },
  get [merchantErrorCodes.merchantMergeInvalid]() {
    return translate("merchantErrors.merchantError.merchantMergeInvalid");
  },
  get [merchantErrorCodes.merchantMergeNameInvalid]() {
    return translate("merchantErrors.merchantError.merchantMergeNameInvalid");
  },
  get [merchantErrorCodes.merchantMergeNoteTooLong]() {
    return translate("merchantErrors.merchantError.merchantMergeNoteTooLong", {
      merchantNoteMaxLength: String(merchantNoteMaxLength),
    });
  },
  get [merchantErrorCodes.merchantMergeOptionsLoadFailed]() {
    return translate(
      "merchantErrors.merchantError.merchantMergeOptionsLoadFailed",
    );
  },
  get [merchantErrorCodes.merchantReadFailed]() {
    return translate("merchantErrors.merchantError.merchantReadFailed");
  },
  get [merchantErrorCodes.merchantTagArchiveFailed]() {
    return translate("merchantErrors.merchantError.merchantTagArchiveFailed");
  },
  get [merchantErrorCodes.merchantTagCreateFailed]() {
    return translate("merchantErrors.merchantError.merchantTagCreateFailed");
  },
  get [merchantErrorCodes.merchantTagIconInvalid]() {
    return translate("merchantErrors.merchantError.merchantTagIconInvalid");
  },
  get [merchantErrorCodes.merchantTagInvalid]() {
    return translate("merchantErrors.merchantError.merchantTagInvalid");
  },
  get [merchantErrorCodes.merchantTagListFailed]() {
    return translate("merchantErrors.merchantError.merchantTagListFailed");
  },
  get [merchantErrorCodes.merchantTagNameRequired]() {
    return translate("merchantErrors.merchantError.merchantTagNameRequired");
  },
  get [merchantErrorCodes.merchantTagNameTooLong]() {
    return translate("merchantErrors.merchantError.merchantTagNameTooLong");
  },
  get [merchantErrorCodes.merchantOrderInvalid]() {
    return translate("merchantErrors.merchantError.merchantOrderInvalid");
  },
  get [merchantErrorCodes.merchantTagOrderInvalid]() {
    return translate("merchantErrors.merchantError.merchantTagOrderInvalid");
  },
  get [merchantErrorCodes.merchantReorderFailed]() {
    return translate("merchantErrors.merchantError.merchantReorderFailed");
  },
  get [merchantErrorCodes.merchantTagReorderFailed]() {
    return translate("merchantErrors.merchantError.merchantTagReorderFailed");
  },
  get [merchantErrorCodes.merchantSetInvalid]() {
    return translate("merchantErrors.merchantError.merchantSetInvalid");
  },
  get [merchantErrorCodes.merchantTagSetInvalid]() {
    return translate("merchantErrors.merchantError.merchantTagSetInvalid");
  },
  get [merchantErrorCodes.merchantTagUpdateFailed]() {
    return translate("merchantErrors.merchantError.merchantTagUpdateFailed");
  },
  get [merchantErrorCodes.nameDuplicate]() {
    return translate("merchantErrors.merchantError.nameDuplicate");
  },
  get [merchantErrorCodes.nameRequired]() {
    return translate("merchantErrors.merchantError.nameRequired");
  },
  get [merchantErrorCodes.nameTooLong]() {
    return translate("merchantErrors.merchantError.nameTooLong");
  },
  get [merchantErrorCodes.noteTooLong]() {
    return translate("merchantErrors.merchantError.noteTooLong", {
      merchantNoteMaxLength: String(merchantNoteMaxLength),
    });
  },
  get [merchantErrorCodes.permissionDenied]() {
    return translate("merchantErrors.merchantError.permissionDenied");
  },
  get [merchantErrorCodes.updateFailed]() {
    return translate("merchantErrors.merchantError.updateFailed");
  },
  get [merchantErrorCodes.websiteUrlInvalid]() {
    return websiteIconErrorMessages.websiteInvalid;
  },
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
export const merchantLoadErrorMessages = translatedMessages({
  listLoadFailed: "merchantErrors.merchantLoadError.listLoadFailed",
  loadFailed: "merchantErrors.merchantLoadError.loadFailed",
});

/** 商家写入查询失败时的文案。 */
export const merchantWriteErrorMessages = translatedMessages({
  createFailed: "merchantErrors.merchantWriteError.createFailed",
  updateFailed: "merchantErrors.merchantWriteError.updateFailed",
});
