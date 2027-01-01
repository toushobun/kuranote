import {
  importNoteMaxLength,
  transferTypeValue,
} from "internal/dataImport/schema";
import { translate } from "i18n/translate";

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
  [dataImportErrorCodes.executionFailed]: translate(
    "dataImportErrors.dataImportError.executionFailed",
  ),
  [dataImportErrorCodes.executionInvalid]: translate(
    "dataImportErrors.dataImportError.executionInvalid",
  ),
  [dataImportErrorCodes.fileTooLarge]: translate(
    "dataImportErrors.dataImportError.fileTooLarge",
  ),
  [dataImportErrorCodes.holderMappingConflict]: translate(
    "dataImportErrors.dataImportError.holderMappingConflict",
  ),
  [dataImportErrorCodes.ledgerInvalid]: translate(
    "dataImportErrors.dataImportError.ledgerInvalid",
  ),
  [dataImportErrorCodes.referenceInvalid]: translate(
    "dataImportErrors.dataImportError.referenceInvalid",
  ),
  [dataImportErrorCodes.validationFailed]: translate(
    "dataImportErrors.dataImportError.validationFailed",
  ),
};

/** 导入文件本身或表结构不正确时的结构性错误。 */
export const importStructuralErrorMessages = {
  fileTypeUnsupported: translate(
    "dataImportErrors.importStructuralError.fileTypeUnsupported",
  ),
  fileUnreadable: translate(
    "dataImportErrors.importStructuralError.fileUnreadable",
  ),
  missingRequiredColumns: (sheetLabel: string, columns: string[]) =>
    translate("dataImportErrors.importStructuralError.missingRequiredColumns", {
      sheetLabel,
      columns: columns.join("、"),
    }),
  sheetNotFound: translate(
    "dataImportErrors.importStructuralError.sheetNotFound",
  ),
  unknownColumns: (sheetLabel: string, columns: string[]) =>
    translate("dataImportErrors.importStructuralError.unknownColumns", {
      sheetLabel,
      columns: columns.join("、"),
    }),
  workbookEmpty: translate(
    "dataImportErrors.importStructuralError.workbookEmpty",
  ),
} as const;

export const importPhotoValidationMessages = {
  invalidPosition: translate(
    "dataImportErrors.importPhotoValidation.invalidPosition",
  ),
  duplicate: translate("dataImportErrors.importPhotoValidation.duplicate"),
  unreadable: translate("dataImportErrors.importPhotoValidation.unreadable"),
  notFirstRow: translate("dataImportErrors.importPhotoValidation.notFirstRow"),
  multipleIncomeExpenseSheets: translate(
    "dataImportErrors.importPhotoValidation.multipleIncomeExpenseSheets",
  ),
  unsupportedSheet: translate(
    "dataImportErrors.importPhotoValidation.unsupportedSheet",
  ),
} as const;

/** 「收支」「转账」「余额变更」表中两种以上共用的行校验错误。 */
export const importRowErrorMessages = {
  accountRequired: translate("dataImportErrors.importRowError.accountRequired"),
  currencyInvalid: translate("dataImportErrors.importRowError.currencyInvalid"),
  dateInvalid: translate("dataImportErrors.importRowError.dateInvalid"),
  holderInvalid: translate("dataImportErrors.importRowError.holderInvalid"),
  noteTooLong: translate("dataImportErrors.importRowError.noteTooLong", {
    importNoteMaxLength: String(importNoteMaxLength),
  }),
} as const;

export const balanceAdjustmentImportErrorMessages = {
  amountInvalid: translate(
    "dataImportErrors.balanceAdjustmentImportError.amountInvalid",
  ),
  typeInvalid: translate(
    "dataImportErrors.balanceAdjustmentImportError.typeInvalid",
  ),
} as const;

export const incomeExpenseImportErrorMessages = {
  amountInvalid: translate(
    "dataImportErrors.incomeExpenseImportError.amountInvalid",
  ),
  billRefFirstRowPlaceholder: (
    billRef: string,
    rowNumber: number,
    columns: string[],
  ) =>
    translate(
      "dataImportErrors.incomeExpenseImportError.billRefFirstRowPlaceholder",
      { billRef, rowNumber: String(rowNumber), columns: columns.join("、") },
    ),
  billRefSharedMismatch: (
    billRef: string,
    firstRowNumber: number,
    rowNumber: number,
    columns: string[],
  ) =>
    translate(
      "dataImportErrors.incomeExpenseImportError.billRefSharedMismatch",
      {
        billRef,
        firstRowNumber: String(firstRowNumber),
        rowNumber: String(rowNumber),
        columns: columns.join("、"),
      },
    ),
  paymentCountMismatch: translate(
    "dataImportErrors.incomeExpenseImportError.paymentCountMismatch",
  ),
  singlePaymentAmount: translate(
    "dataImportErrors.incomeExpenseImportError.singlePaymentAmount",
  ),
  parentCategoryRequired: translate(
    "dataImportErrors.incomeExpenseImportError.parentCategoryRequired",
  ),
  typeInvalid: translate(
    "dataImportErrors.incomeExpenseImportError.typeInvalid",
  ),
} as const;

export const importIncomeLinkErrorMessages = {
  featureDisabled: translate(
    "dataImportErrors.importIncomeLinkError.featureDisabled",
  ),
  invalidCategory: translate(
    "dataImportErrors.importIncomeLinkError.invalidCategory",
  ),
  pendingInvalid: translate(
    "dataImportErrors.importIncomeLinkError.pendingInvalid",
  ),
  targetRequired: translate(
    "dataImportErrors.importIncomeLinkError.targetRequired",
  ),
  targetInvalid: translate(
    "dataImportErrors.importIncomeLinkError.targetInvalid",
  ),
  targetNotExpense: translate(
    "dataImportErrors.importIncomeLinkError.targetNotExpense",
  ),
  targetUnexpected: translate(
    "dataImportErrors.importIncomeLinkError.targetUnexpected",
  ),
  targetNotPending: translate(
    "dataImportErrors.importIncomeLinkError.targetNotPending",
  ),
  targetSameGroup: translate(
    "dataImportErrors.importIncomeLinkError.targetSameGroup",
  ),
  dependencyCycle: translate(
    "dataImportErrors.importIncomeLinkError.dependencyCycle",
  ),
  multipleSheets: translate(
    "dataImportErrors.importIncomeLinkError.multipleSheets",
  ),
  targetNotImported: translate(
    "dataImportErrors.importIncomeLinkError.targetNotImported",
  ),
  systemCategoryMissing: translate(
    "dataImportErrors.importIncomeLinkError.systemCategoryMissing",
  ),
  currencyInvalid: translate(
    "dataImportErrors.importIncomeLinkError.currencyInvalid",
  ),
  rateMissing: translate("dataImportErrors.importIncomeLinkError.rateMissing"),
} as const;

export const transferImportErrorMessages = {
  amountInvalid: translate(
    "dataImportErrors.transferImportError.amountInvalid",
  ),
  targetAmountRequired: translate(
    "dataImportErrors.transferImportError.targetAmountRequired",
  ),
  targetAmountInvalid: translate(
    "dataImportErrors.transferImportError.targetAmountInvalid",
  ),
  targetAmountMismatch: translate(
    "dataImportErrors.transferImportError.targetAmountMismatch",
  ),
  feeAmountInvalid: translate(
    "dataImportErrors.transferImportError.feeAmountInvalid",
  ),
  fromAccountCurrencyInvalid: translate(
    "dataImportErrors.transferImportError.fromAccountCurrencyInvalid",
  ),
  fromAccountRequired: translate(
    "dataImportErrors.transferImportError.fromAccountRequired",
  ),
  sameAccount: translate("dataImportErrors.transferImportError.sameAccount"),
  toAccountCurrencyInvalid: translate(
    "dataImportErrors.transferImportError.toAccountCurrencyInvalid",
  ),
  toAccountRequired: translate(
    "dataImportErrors.transferImportError.toAccountRequired",
  ),
  typeInvalid: translate("dataImportErrors.transferImportError.typeInvalid", {
    transferTypeValue: String(transferTypeValue),
  }),
} as const;

export const dataImportExecutionErrorMessages = {
  accountAmbiguous: (name: string) =>
    translate("dataImportErrors.dataImportExecutionError.accountAmbiguous", {
      name,
    }),
  childCategoryRequired: (parentName: string) =>
    translate(
      "dataImportErrors.dataImportExecutionError.childCategoryRequired",
      { parentName },
    ),
  holderAmbiguous: (name: string) =>
    translate("dataImportErrors.dataImportExecutionError.holderAmbiguous", {
      name,
    }),
  holderMappingInvalid: translate(
    "dataImportErrors.dataImportExecutionError.holderMappingInvalid",
  ),
  holderMissingWarning: (name: string) =>
    translate(
      "dataImportErrors.dataImportExecutionError.holderMissingWarning",
      { name },
    ),
  merchantAmbiguous: (name: string) =>
    translate("dataImportErrors.dataImportExecutionError.merchantAmbiguous", {
      name,
    }),
  newPlaceholderMemberConflict: (names: string[]) =>
    translate(
      "dataImportErrors.dataImportExecutionError.newPlaceholderMemberConflict",
      {
        names: names.join("」「"),
        namesPresent: String(names.length > 0),
      },
    ),
  newPlaceholderNameConflict: translate(
    "dataImportErrors.dataImportExecutionError.newPlaceholderNameConflict",
  ),
  rowFailed: translate("dataImportErrors.dataImportExecutionError.rowFailed"),
  photoUploadFailed: translate(
    "dataImportErrors.dataImportExecutionError.photoUploadFailed",
  ),
} as const;

/** 随手记导入（#876）文件层面的问题。 */
export const suishoujiFileErrorMessages = {
  fileUnreadable: translate(
    "dataImportErrors.suishoujiFileError.fileUnreadable",
  ),
  missingColumns: (sheet: string, columns: string[]) =>
    translate("dataImportErrors.suishoujiFileError.missingColumns", {
      sheet,
      columns: columns.join("」「"),
    }),
  renamedCategory: (name: string) =>
    translate("dataImportErrors.suishoujiFileError.renamedCategory", { name }),
  notSuishoujiFile: translate(
    "dataImportErrors.suishoujiFileError.notSuishoujiFile",
  ),
} as const;

/** 后台导入（#1242）任务本身的问题。 */
export const importJobMessages = {
  alreadyRunning: translate("dataImportErrors.importJob.alreadyRunning"),
  loadFailed: translate("dataImportErrors.importJob.loadFailed"),
  notFound: translate("dataImportErrors.importJob.notFound"),
  retryFailed: translate("dataImportErrors.importJob.retryFailed"),
  failedRowsFailed: translate("dataImportErrors.importJob.failedRowsFailed"),
  startFailed: translate("dataImportErrors.importJob.startFailed"),
  stopFailed: translate("dataImportErrors.importJob.stopFailed"),
  listFailed: translate("dataImportErrors.importJob.listFailed"),
  undoFailed: translate("dataImportErrors.importJob.undoFailed"),
  undoNotFinished: translate("dataImportErrors.importJob.undoNotFinished"),
  undoExpired: translate("dataImportErrors.importJob.undoExpired"),
  undoAccountArchived: translate(
    "dataImportErrors.importJob.undoAccountArchived",
  ),
  uploadFailed: translate("dataImportErrors.importJob.uploadFailed"),
} as const;
