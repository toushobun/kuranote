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
  [categoryErrorCodes.archiveFailed]: "分类删除失败。",
  [categoryErrorCodes.categoryInvalid]: "分类指定不正确。",
  [categoryErrorCodes.createFailed]:
    "分类新增失败。请确认分类名称是否重复，或稍后重试。",
  [categoryErrorCodes.iconInvalid]: "请选择图标库中的分类图标。",
  [categoryErrorCodes.ledgerInvalid]: "账本不存在或已删除。",
  [categoryErrorCodes.mergeConflict]: "小分类已发生变化，请刷新页面后重试。",
  [categoryErrorCodes.mergeFailed]: "小分类合并失败，请稍后重试。",
  [categoryErrorCodes.mergeInvalid]: "只能合并同为支出或同为收入的两个小分类。",
  [categoryErrorCodes.moveFailed]: "小分类移动失败，请稍后重试。",
  [categoryErrorCodes.nameConflict]:
    "目标大分类下已有同名小分类，可以改用「合并到其他小分类」。",
  [categoryErrorCodes.nameRequired]: "请输入分类名称。",
  [categoryErrorCodes.nameReserved]: translate("category.system.nameReserved"),
  [categoryErrorCodes.systemLocked]: translate("category.system.locked"),
  [categoryErrorCodes.systemParentLocked]: translate(
    "category.system.parentLocked",
  ),
  [categoryErrorCodes.systemInvalid]: translate("category.system.invalid"),
  [categoryErrorCodes.nameTooLong]: "分类名称不能超过 100 个字符。",
  [categoryErrorCodes.orderInvalid]: "分类排序内容不正确。",
  [categoryErrorCodes.parentInvalid]: "大分类指定不正确。",
  [categoryErrorCodes.permissionDenied]: "只有账本所有者或管理员可以维护分类。",
  [categoryErrorCodes.reorderConflict]:
    "分类列表已发生变化，请刷新页面后重试。",
  [categoryErrorCodes.reorderFailed]: "分类排序保存失败，请稍后重试。",
  [categoryErrorCodes.recordCountsLoadFailed]: "记录笔数读取失败，请稍后重试。",
  [categoryErrorCodes.typeInvalid]: "分类类型不正确。",
  [categoryErrorCodes.updateFailed]:
    "分类更新失败。请确认分类名称是否重复，或稍后重试。",
};

/** 分类读取查询失败时的文案。 */
export const categoryLoadErrorMessages = {
  categoriesLoadFailed: "分类加载失败，请稍后重试。",
  parentLoadFailed: "大分类加载失败，请稍后重试。",
  siblingsLoadFailed: "同级分类加载失败，请稍后重试。",
  summariesLoadFailed: "分类信息加载失败，请稍后重试。",
} as const;

/** 分类写入查询失败时的文案。 */
export const categoryWriteErrorMessages = {
  archiveFailed: "分类删除失败，请稍后重试。",
  createFailed: "分类创建失败，请稍后重试。",
  updateFailed: "分类更新失败，请稍后重试。",
} as const;
