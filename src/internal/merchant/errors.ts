import { merchantNoteMaxLength } from "config/merchantLimits";
import {
  websiteIconErrorCodes,
  websiteIconErrorMessages,
} from "internal/shared/websiteIcon/errors";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";

export const merchantErrorCodes = {
  aliasDuplicate: "alias_duplicate",
  aliasInvalid: "alias_invalid",
  aliasPreferredUpdateFailed: "alias_preferred_update_failed",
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
  | typeof merchantErrorCodes.aliasPreferredUpdateFailed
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
  merchantErrorCodes.aliasPreferredUpdateFailed,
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
  merchantErrorCodes.nameRequired,
  merchantErrorCodes.nameTooLong,
  merchantErrorCodes.noteTooLong,
  merchantErrorCodes.permissionDenied,
  merchantErrorCodes.updateFailed,
  merchantErrorCodes.websiteUrlInvalid,
]);

export const merchantErrorMessages: Record<MerchantErrorCode, string> = {
  [merchantErrorCodes.merchantPresetInvalid]:
    "预设商家已更新或与账本币种不一致，请重新打开后选择。",
  [merchantErrorCodes.merchantPresetLoadFailed]:
    "预设商家读取失败，请稍后重试。",
  [merchantErrorCodes.merchantPresetAddFailed]:
    "预设商家添加失败，请稍后重试。",
  [merchantErrorCodes.aliasDuplicate]: "商家别名已存在，请修改后重试。",
  [merchantErrorCodes.aliasInvalid]: "商家别名指定不正确。",
  [merchantErrorCodes.aliasPreferredUpdateFailed]:
    "展示名更新失败，请稍后重试。",
  [merchantErrorCodes.aliasTooLong]: "商家别名不能超过 100 个字符。",
  [merchantErrorCodes.archiveFailed]: "商家归档失败，请稍后重试。",
  [merchantErrorCodes.authRequired]: sharedErrorMessages.authRequired,
  [merchantErrorCodes.createFailed]:
    "商家新增失败。请确认商家名称是否重复，或稍后重试。",
  [merchantErrorCodes.ledgerInvalid]: "账本不存在、已停用或您无法访问。",
  [merchantErrorCodes.merchantAliasListFailed]:
    "商家别名列表加载失败，请稍后重试。",
  [merchantErrorCodes.merchantAliasReadFailed]:
    "商家别名读取失败，请稍后重试。",
  [merchantErrorCodes.merchantIconFetchFailed]:
    websiteIconErrorMessages.fetchFailed,
  [merchantErrorCodes.merchantIconRedirectInvalid]:
    websiteIconErrorMessages.redirectInvalid,
  [merchantErrorCodes.merchantInvalid]: "商家指定不正确。",
  [merchantErrorCodes.merchantListFailed]: "商家列表加载失败，请稍后重试。",
  [merchantErrorCodes.merchantMergeFailed]:
    "商家合并失败。其中一个商家可能已被归档或合并，请刷新后重试。",
  [merchantErrorCodes.merchantMergeInvalid]: "请选择另一个商家来合并。",
  [merchantErrorCodes.merchantMergeNameInvalid]:
    "合并后的名称只能从两个商家的名称中选择。",
  [merchantErrorCodes.merchantMergeNoteTooLong]: `两个商家的备注合起来超过 ${merchantNoteMaxLength} 个字，请先缩短备注再合并。`,
  [merchantErrorCodes.merchantMergeOptionsLoadFailed]:
    "商家列表读取失败，请稍后重试。",
  [merchantErrorCodes.merchantReadFailed]: "商家信息读取失败，请稍后重试。",
  [merchantErrorCodes.merchantTagArchiveFailed]: "分类归档失败，请稍后重试。",
  [merchantErrorCodes.merchantTagCreateFailed]:
    "分类新增失败。请确认分类名称是否重复，或稍后重试。",
  [merchantErrorCodes.merchantTagIconInvalid]: "请选择分类图标。",
  [merchantErrorCodes.merchantTagInvalid]: "该商家分类不存在或已不可用。",
  [merchantErrorCodes.merchantTagListFailed]: "商家分类加载失败，请稍后重试。",
  [merchantErrorCodes.merchantTagNameRequired]: "请输入分类名称。",
  [merchantErrorCodes.merchantTagNameTooLong]: "分类名称不能超过 100 个字符。",
  [merchantErrorCodes.merchantOrderInvalid]: "商家排序内容不正确。",
  [merchantErrorCodes.merchantTagOrderInvalid]: "分类排序内容不正确。",
  [merchantErrorCodes.merchantReorderFailed]: "商家排序保存失败，请稍后重试。",
  [merchantErrorCodes.merchantTagReorderFailed]:
    "分类排序保存失败，请稍后重试。",
  [merchantErrorCodes.merchantSetInvalid]:
    "商家列表已发生变化，请刷新页面后重试。",
  [merchantErrorCodes.merchantTagSetInvalid]:
    "分类列表已发生变化，请刷新页面后重试。",
  [merchantErrorCodes.merchantTagUpdateFailed]:
    "分类更新失败。请确认分类名称是否重复，或稍后重试。",
  [merchantErrorCodes.nameRequired]: "请输入商家名称。",
  [merchantErrorCodes.nameTooLong]: "商家名称不能超过 100 个字符。",
  [merchantErrorCodes.noteTooLong]: `备注不能超过 ${merchantNoteMaxLength} 个字。`,
  [merchantErrorCodes.permissionDenied]: "只有账本所有者或管理员可以维护商家。",
  [merchantErrorCodes.updateFailed]:
    "商家更新失败。请确认商家名称是否重复，或稍后重试。",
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
  listLoadFailed: "商家列表读取失败，请稍后重试。",
  loadFailed: "商家读取失败，请稍后重试。",
} as const;

/** 商家写入查询失败时的文案。 */
export const merchantWriteErrorMessages = {
  createFailed: "商家新增失败，请稍后重试。",
  updateFailed: "商家更新失败，请稍后重试。",
} as const;
