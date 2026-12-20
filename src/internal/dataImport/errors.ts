import {
  importNoteMaxLength,
  transferTypeValue,
} from "internal/dataImport/schema";

export const dataImportErrorCodes = {
  executionFailed: "execution_failed",
  executionInvalid: "execution_invalid",
  fileTooLarge: "file_too_large",
  holderMappingConflict: "holder_mapping_conflict",
  ledgerInvalid: "ledger_invalid",
  referenceInvalid: "reference_invalid",
  validationFailed: "validation_failed",
} as const;

export type DataImportErrorCode =
  (typeof dataImportErrorCodes)[keyof typeof dataImportErrorCodes];

export const dataImportErrorMessages: Record<DataImportErrorCode, string> = {
  [dataImportErrorCodes.executionFailed]: "数据导入失败，请稍后重试。",
  [dataImportErrorCodes.executionInvalid]:
    "导入文件或进度信息已变化，请重新检查格式后再导入。",
  [dataImportErrorCodes.fileTooLarge]: "文件大小不能超过 300MB。",
  [dataImportErrorCodes.holderMappingConflict]:
    "持有人映射与账本当前的成员或待邀请成员冲突，请重新检查后再导入。",
  [dataImportErrorCodes.ledgerInvalid]: "账本不存在、已停用或您无法访问。",
  [dataImportErrorCodes.referenceInvalid]: "导入数据引用的基础资料不正确。",
  [dataImportErrorCodes.validationFailed]: "文件检查失败，请稍后重试。",
};

/** 导入文件本身或表结构不正确时的结构性错误。 */
export const importStructuralErrorMessages = {
  fileTypeUnsupported: "仅支持 Excel 文件。",
  fileUnreadable: "文件无法解析，请确认文件未损坏且是有效的 Excel 文件。",
  missingRequiredColumns: (sheetLabel: string, columns: string[]) =>
    `「${sheetLabel}」表缺少必填列：${columns.join("、")}。`,
  sheetNotFound: "未找到「收支」「转账」或「余额变更」表，无法导入。",
  unknownColumns: (sheetLabel: string, columns: string[]) =>
    `「${sheetLabel}」表存在无法识别的列：${columns.join("、")}，请确认列名是否正确。`,
  workbookEmpty: "文件为空或没有可识别的数据表。",
} as const;

export const importPhotoValidationMessages = {
  invalidPosition: "图片必须位于「照片1」～「照片5」列的数据行。",
  duplicate: "同一行的同一照片列不能放置多张图片。",
  unreadable: "图片无法读取或解码，请替换后重试。",
  notFirstRow: "账单关联的照片只能放在该组第一行。",
  multipleIncomeExpenseSheets:
    "含照片时只能保留一个「收支」表，否则无法区分图片对应的记录。",
  unsupportedSheet: "小票照片只能放在「收支」表的「照片1」～「照片5」列。",
} as const;

/** 「收支」「转账」「余额变更」表中两种以上共用的行校验错误。 */
export const importRowErrorMessages = {
  accountRequired: "账户不能为空。",
  currencyInvalid: "账户币种必须是 3 位字母代码，例如 CNY。",
  dateInvalid: "日期格式不正确，应为 YYYY-MM-DD HH:MM:SS。",
  holderInvalid:
    "账户持有人只能填写 0 个或 1 个持有人姓名，不支持填写多个持有人。",
  noteTooLong: `备注不能超过 ${importNoteMaxLength} 个字符。`,
} as const;

export const balanceAdjustmentImportErrorMessages = {
  amountInvalid: "金额必须是非零、绝对值小于 1 万亿且不超过两位小数的数字。",
  typeInvalid: "交易类型必须是「余额变更」。",
} as const;

export const incomeExpenseImportErrorMessages = {
  amountInvalid: "金额必须是不超过两位小数的非负数字。",
  billRefFirstRowPlaceholder: (
    billRef: string,
    rowNumber: number,
    columns: string[],
  ) =>
    `账单关联「${billRef}」下第 ${rowNumber} 行是该账单关联首次出现的行，${columns.join("、")} 不能填写「-」，需提供实际值。`,
  billRefSharedMismatch: (
    billRef: string,
    firstRowNumber: number,
    rowNumber: number,
    columns: string[],
  ) =>
    `账单关联「${billRef}」下第 ${firstRowNumber} 行与第 ${rowNumber} 行的 ${columns.join("、")} 不一致，无法合并为同一笔交易。`,
  paymentCountMismatch:
    "账户、账户持有人、账户类型和付款金额的个数必须一致（持有人整格可留空）。",
  singlePaymentAmount: "只有一个账户时，付款金额必须留空。",
  parentCategoryRequired: "一级分类不能为空。",
  typeInvalid: "交易类型必须是「支出」或「收入」。",
} as const;

export const importIncomeLinkErrorMessages = {
  featureDisabled:
    "当前账本未开启退款、报销功能，请先在账本设置中开启后再导入。",
  invalidCategory:
    "「特殊收入」只能用于收入明细，二级分类必须为「退款」或「报销」；其他分类不能使用系统保留名称。",
  pendingInvalid: "「待报销」只能在支出明细填写「是」或留空。",
  targetRequired: "退款或报销必须填写「原支出行」。",
  targetInvalid: "「原支出行」必须是大于 1 的整数行号。",
  targetNotExpense: "「原支出行」必须指向同一收支表中的支出明细。",
  targetUnexpected: "只有退款或报销可以填写「原支出行」。",
  targetNotPending: "报销关联的原支出必须填写「待报销」为「是」。",
  targetSameGroup: "不能关联同一笔账单中的原支出。",
  dependencyCycle: "账单之间存在循环关联，无法确定导入顺序。",
  multipleSheets: "包含退款或报销关联时只能有一个「收支」表。",
  targetNotImported: "无法取得对应原支出明细，可能未成功导入或读取失败。",
  systemCategoryMissing: "当前账本缺少对应的退款或报销系统分类。",
  currencyInvalid: "退款或报销与原支出之间的币种不支持换算。",
  rateMissing: "退款或报销与原支出之间缺少对应日期的汇率。",
} as const;

export const transferImportErrorMessages = {
  amountInvalid: "金额必须是大于 0、符合币种精度的数字。",
  targetAmountRequired: "不同币种转账必须填写到账金额。",
  targetAmountInvalid: "到账金额必须是大于 0、符合币种精度的数字。",
  targetAmountMismatch: "同币种转账的到账金额必须与金额相同。",
  feeAmountInvalid: "手续费必须是大于 0、符合转出账户币种精度的数字。",
  fromAccountCurrencyInvalid: "转出账户币种必须是 3 位字母代码，例如 CNY。",
  fromAccountRequired: "转出账户不能为空。",
  sameAccount: "转出账户与转入账户不能是同一个账户。",
  toAccountCurrencyInvalid: "转入账户币种必须是 3 位字母代码，例如 CNY。",
  toAccountRequired: "转入账户不能为空。",
  typeInvalid: `交易类型必须是「${transferTypeValue}」。`,
} as const;

export const dataImportExecutionErrorMessages = {
  accountAmbiguous: (name: string) =>
    `账本内存在多个名称、持有人、币种和账户类型都相同的账户「${name}」，无法确定应使用哪一个。`,
  childCategoryRequired: (parentName: string) =>
    `一级分类「${parentName}」没有填写二级分类；当前交易记录必须使用二级分类。`,
  holderAmbiguous: (name: string) =>
    `账本内存在多个显示名为「${name}」的成员，无法确定账户持有人。`,
  holderMappingInvalid:
    "持有人映射里包含不属于当前账本的成员或待邀请成员（可能已加入账本或已被删除），请重新检查格式后再导入。",
  holderMissingWarning: (name: string) =>
    `账本内找不到显示名为「${name}」的有效成员，已按无持有人继续导入该笔记录。`,
  merchantAmbiguous: (name: string) =>
    `账本内存在多个可匹配「${name}」的商家，无法确定应使用哪一个。`,
  newPlaceholderMemberConflict: (names: string[]) =>
    names.length > 0
      ? `「${names.join("」「")}」与账本成员同名，不能新建为待邀请成员，请在持有人映射里改为选择该成员。`
      : "要新建的待邀请成员与账本成员同名，请在持有人映射里改为选择该成员。",
  newPlaceholderNameConflict:
    "账本里已有同名的待邀请成员，请在持有人映射里直接选择那位待邀请成员。",
  rowFailed: "该条记录导入失败，请稍后重试。",
  photoUploadFailed: "该条记录的小票照片上传失败，未创建记录。",
} as const;

/** 随手记导入（#876）文件层面的问题。 */
export const suishoujiFileErrorMessages = {
  fileUnreadable: "文件无法解析，请确认文件未损坏且是有效的 Excel 文件。",
  missingColumns: (sheet: string, columns: string[]) =>
    `「${sheet}」表缺少「${columns.join("」「")}」列，请使用随手记导出的原始文件。`,
  renamedCategory: (name: string) => `${name}（随手记）`,
  notSuishoujiFile:
    "没有找到随手记导出的「支出」「收入」「转账」「余额变更」表，请确认是随手记导出的文件。",
} as const;

/** 后台导入（#1242）任务本身的问题。 */
export const importJobMessages = {
  alreadyRunning: "这个账本有导入正在进行，请等它完成后再导入。",
  loadFailed: "导入进度读取失败，请稍后重试。",
  notFound: "找不到这次导入，可能已被删除。",
  retryFailed: "重试没能开始，请稍后再试。",
  failedRowsFailed: "失败的行读取失败，请稍后重试。",
  startFailed: "导入没能开始，请稍后重试。",
  stopFailed: "停止导入失败，请稍后重试。",
  listFailed: "导入记录读取失败，请稍后重试。",
  undoFailed:
    "撤回没能完成，请稍后再试。已删除的记录不会恢复，再点一次撤回会接着删。",
  undoNotFinished: "导入还没结束，结束后才能撤回。",
  undoLinked:
    "这次导入的支出后来被别的退款或报销关联了，请先删掉那笔退款或报销再撤回。",
  undoAccountArchived: "这次导入的记录用到了已归档的账户，请先恢复账户再撤回。",
  uploadFailed: "上传导入内容失败，请检查网络后重新点「开始导入」。",
} as const;
