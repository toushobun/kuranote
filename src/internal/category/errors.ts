import { translate } from "i18n/translate";

export const categoryErrorCodes = {
  archiveFailed: "archive_failed",
  categoryInvalid: "category_invalid",
  createFailed: "create_failed",
  iconInvalid: "icon_invalid",
  ledgerInvalid: "ledger_invalid",
  mergeConflict: "merge_conflict",
  mergeFailed: "merge_failed",
  mergeInvalid: "category_merge_invalid",
  moveFailed: "move_failed",
  nameConflict: "category_name_conflict",
  nameRequired: "name_required",
  nameReserved: "category_name_reserved",
  systemLocked: "category_system_locked",
  systemParentLocked: "category_system_parent_locked",
  systemInvalid: "category_system_invalid",
  nameTooLong: "name_too_long",
  orderInvalid: "order_invalid",
  parentInvalid: "parent_invalid",
  permissionDenied: "permission_denied",
  reorderConflict: "reorder_conflict",
  reorderFailed: "reorder_failed",
  recordCountsLoadFailed: "record_counts_load_failed",
  typeInvalid: "type_invalid",
  updateFailed: "update_failed",
} as const;

export type CategoryErrorCode =
  (typeof categoryErrorCodes)[keyof typeof categoryErrorCodes];

export type CategoryValidationErrorCode =
  | typeof categoryErrorCodes.categoryInvalid
  | typeof categoryErrorCodes.iconInvalid
  | typeof categoryErrorCodes.mergeInvalid
  | typeof categoryErrorCodes.nameReserved
  | typeof categoryErrorCodes.systemLocked
  | typeof categoryErrorCodes.systemParentLocked
  | typeof categoryErrorCodes.systemInvalid
  | typeof categoryErrorCodes.nameRequired
  | typeof categoryErrorCodes.nameTooLong
  | typeof categoryErrorCodes.orderInvalid
  | typeof categoryErrorCodes.parentInvalid
  | typeof categoryErrorCodes.typeInvalid;

export const categoryErrorMessages: Record<CategoryErrorCode, string> = {
  [categoryErrorCodes.archiveFailed]: translate(
    "categoryErrors.categoryError.archiveFailed",
  ),
  [categoryErrorCodes.categoryInvalid]: translate(
    "categoryErrors.categoryError.categoryInvalid",
  ),
  [categoryErrorCodes.createFailed]: translate(
    "categoryErrors.categoryError.createFailed",
  ),
  [categoryErrorCodes.iconInvalid]: translate(
    "categoryErrors.categoryError.iconInvalid",
  ),
  [categoryErrorCodes.ledgerInvalid]: translate(
    "categoryErrors.categoryError.ledgerInvalid",
  ),
  [categoryErrorCodes.mergeConflict]: translate(
    "categoryErrors.categoryError.mergeConflict",
  ),
  [categoryErrorCodes.mergeFailed]: translate(
    "categoryErrors.categoryError.mergeFailed",
  ),
  [categoryErrorCodes.mergeInvalid]: translate(
    "categoryErrors.categoryError.mergeInvalid",
  ),
  [categoryErrorCodes.moveFailed]: translate(
    "categoryErrors.categoryError.moveFailed",
  ),
  [categoryErrorCodes.nameConflict]: translate(
    "categoryErrors.categoryError.nameConflict",
  ),
  [categoryErrorCodes.nameRequired]: translate(
    "categoryErrors.categoryError.nameRequired",
  ),
  [categoryErrorCodes.nameReserved]: translate("category.system.nameReserved"),
  [categoryErrorCodes.systemLocked]: translate("category.system.locked"),
  [categoryErrorCodes.systemParentLocked]: translate(
    "category.system.parentLocked",
  ),
  [categoryErrorCodes.systemInvalid]: translate("category.system.invalid"),
  [categoryErrorCodes.nameTooLong]: translate(
    "categoryErrors.categoryError.nameTooLong",
  ),
  [categoryErrorCodes.orderInvalid]: translate(
    "categoryErrors.categoryError.orderInvalid",
  ),
  [categoryErrorCodes.parentInvalid]: translate(
    "categoryErrors.categoryError.parentInvalid",
  ),
  [categoryErrorCodes.permissionDenied]: translate(
    "categoryErrors.categoryError.permissionDenied",
  ),
  [categoryErrorCodes.reorderConflict]: translate(
    "categoryErrors.categoryError.reorderConflict",
  ),
  [categoryErrorCodes.reorderFailed]: translate(
    "categoryErrors.categoryError.reorderFailed",
  ),
  [categoryErrorCodes.recordCountsLoadFailed]: translate(
    "categoryErrors.categoryError.recordCountsLoadFailed",
  ),
  [categoryErrorCodes.typeInvalid]: translate(
    "categoryErrors.categoryError.typeInvalid",
  ),
  [categoryErrorCodes.updateFailed]: translate(
    "categoryErrors.categoryError.updateFailed",
  ),
};

/** 分类读取查询失败时的文案。 */
export const categoryLoadErrorMessages = {
  categoriesLoadFailed: translate(
    "categoryErrors.categoryLoadError.categoriesLoadFailed",
  ),
  parentLoadFailed: translate(
    "categoryErrors.categoryLoadError.parentLoadFailed",
  ),
  siblingsLoadFailed: translate(
    "categoryErrors.categoryLoadError.siblingsLoadFailed",
  ),
  summariesLoadFailed: translate(
    "categoryErrors.categoryLoadError.summariesLoadFailed",
  ),
} as const;

/** 分类写入查询失败时的文案。 */
export const categoryWriteErrorMessages = {
  archiveFailed: translate("categoryErrors.categoryWriteError.archiveFailed"),
  createFailed: translate("categoryErrors.categoryWriteError.createFailed"),
  updateFailed: translate("categoryErrors.categoryWriteError.updateFailed"),
} as const;
