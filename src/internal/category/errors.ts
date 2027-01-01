import { translatedMessages } from "i18n/translatedMessages";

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

export const categoryErrorMessages: Record<CategoryErrorCode, string> =
  translatedMessages({
    [categoryErrorCodes.archiveFailed]:
      "categoryErrors.categoryError.archiveFailed",
    [categoryErrorCodes.categoryInvalid]:
      "categoryErrors.categoryError.categoryInvalid",
    [categoryErrorCodes.createFailed]:
      "categoryErrors.categoryError.createFailed",
    [categoryErrorCodes.iconInvalid]:
      "categoryErrors.categoryError.iconInvalid",
    [categoryErrorCodes.ledgerInvalid]:
      "categoryErrors.categoryError.ledgerInvalid",
    [categoryErrorCodes.mergeConflict]:
      "categoryErrors.categoryError.mergeConflict",
    [categoryErrorCodes.mergeFailed]:
      "categoryErrors.categoryError.mergeFailed",
    [categoryErrorCodes.mergeInvalid]:
      "categoryErrors.categoryError.mergeInvalid",
    [categoryErrorCodes.moveFailed]: "categoryErrors.categoryError.moveFailed",
    [categoryErrorCodes.nameConflict]:
      "categoryErrors.categoryError.nameConflict",
    [categoryErrorCodes.nameRequired]:
      "categoryErrors.categoryError.nameRequired",
    [categoryErrorCodes.nameReserved]: "category.system.nameReserved",
    [categoryErrorCodes.systemLocked]: "category.system.locked",
    [categoryErrorCodes.systemParentLocked]: "category.system.parentLocked",
    [categoryErrorCodes.systemInvalid]: "category.system.invalid",
    [categoryErrorCodes.nameTooLong]:
      "categoryErrors.categoryError.nameTooLong",
    [categoryErrorCodes.orderInvalid]:
      "categoryErrors.categoryError.orderInvalid",
    [categoryErrorCodes.parentInvalid]:
      "categoryErrors.categoryError.parentInvalid",
    [categoryErrorCodes.permissionDenied]:
      "categoryErrors.categoryError.permissionDenied",
    [categoryErrorCodes.reorderConflict]:
      "categoryErrors.categoryError.reorderConflict",
    [categoryErrorCodes.reorderFailed]:
      "categoryErrors.categoryError.reorderFailed",
    [categoryErrorCodes.recordCountsLoadFailed]:
      "categoryErrors.categoryError.recordCountsLoadFailed",
    [categoryErrorCodes.typeInvalid]:
      "categoryErrors.categoryError.typeInvalid",
    [categoryErrorCodes.updateFailed]:
      "categoryErrors.categoryError.updateFailed",
  });

/** 分类读取查询失败时的文案。 */
export const categoryLoadErrorMessages = translatedMessages({
  categoriesLoadFailed: "categoryErrors.categoryLoadError.categoriesLoadFailed",
  parentLoadFailed: "categoryErrors.categoryLoadError.parentLoadFailed",
  siblingsLoadFailed: "categoryErrors.categoryLoadError.siblingsLoadFailed",
  summariesLoadFailed: "categoryErrors.categoryLoadError.summariesLoadFailed",
});

/** 分类写入查询失败时的文案。 */
export const categoryWriteErrorMessages = translatedMessages({
  archiveFailed: "categoryErrors.categoryWriteError.archiveFailed",
  createFailed: "categoryErrors.categoryWriteError.createFailed",
  updateFailed: "categoryErrors.categoryWriteError.updateFailed",
});
