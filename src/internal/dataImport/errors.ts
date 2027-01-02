import {
  importNoteMaxLength,
  transferTypeValue,
} from "internal/dataImport/schema";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";
import { localizeImportColumn } from "internal/dataImport/entity/importLocalization";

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

export const dataImportErrorMessages: Record<DataImportErrorCode, string> =
  translatedMessages({
    [dataImportErrorCodes.executionFailed]:
      "dataImportErrors.dataImportError.executionFailed",
    [dataImportErrorCodes.executionInvalid]:
      "dataImportErrors.dataImportError.executionInvalid",
    [dataImportErrorCodes.fileTooLarge]:
      "dataImportErrors.dataImportError.fileTooLarge",
    [dataImportErrorCodes.holderMappingConflict]:
      "dataImportErrors.dataImportError.holderMappingConflict",
    [dataImportErrorCodes.ledgerInvalid]:
      "dataImportErrors.dataImportError.ledgerInvalid",
    [dataImportErrorCodes.referenceInvalid]:
      "dataImportErrors.dataImportError.referenceInvalid",
    [dataImportErrorCodes.validationFailed]:
      "dataImportErrors.dataImportError.validationFailed",
  });

/** 导入文件本身或表结构不正确时的结构性错误。 */
export const importStructuralErrorMessages = {
  get fileTypeUnsupported() {
    return translate(
      "dataImportErrors.importStructuralError.fileTypeUnsupported",
    );
  },
  get fileUnreadable() {
    return translate("dataImportErrors.importStructuralError.fileUnreadable");
  },
  missingRequiredColumns: (sheetLabel: string, columns: string[]) =>
    translate("dataImportErrors.importStructuralError.missingRequiredColumns", {
      sheetLabel,
      columns: columns.map(localizeImportColumn).join("、"),
    }),
  get sheetNotFound() {
    return translate("dataImportErrors.importStructuralError.sheetNotFound");
  },
  unknownColumns: (sheetLabel: string, columns: string[]) =>
    translate("dataImportErrors.importStructuralError.unknownColumns", {
      sheetLabel,
      columns: columns.map(localizeImportColumn).join("、"),
    }),
  get workbookEmpty() {
    return translate("dataImportErrors.importStructuralError.workbookEmpty");
  },
} as const;

export const importPhotoValidationMessages = translatedMessages({
  invalidPosition: "dataImportErrors.importPhotoValidation.invalidPosition",
  duplicate: "dataImportErrors.importPhotoValidation.duplicate",
  unreadable: "dataImportErrors.importPhotoValidation.unreadable",
  notFirstRow: "dataImportErrors.importPhotoValidation.notFirstRow",
  multipleIncomeExpenseSheets:
    "dataImportErrors.importPhotoValidation.multipleIncomeExpenseSheets",
  unsupportedSheet: "dataImportErrors.importPhotoValidation.unsupportedSheet",
});

/** 「收支」「转账」「余额变更」表中两种以上共用的行校验错误。 */
export const importRowErrorMessages = {
  get accountRequired() {
    return translate("dataImportErrors.importRowError.accountRequired");
  },
  get currencyInvalid() {
    return translate("dataImportErrors.importRowError.currencyInvalid");
  },
  get dateInvalid() {
    return translate("dataImportErrors.importRowError.dateInvalid");
  },
  get holderInvalid() {
    return translate("dataImportErrors.importRowError.holderInvalid");
  },
  get noteTooLong() {
    return translate("dataImportErrors.importRowError.noteTooLong", {
      importNoteMaxLength: String(importNoteMaxLength),
    });
  },
} as const;

export const balanceAdjustmentImportErrorMessages = translatedMessages({
  amountInvalid: "dataImportErrors.balanceAdjustmentImportError.amountInvalid",
  typeInvalid: "dataImportErrors.balanceAdjustmentImportError.typeInvalid",
});

export const incomeExpenseImportErrorMessages = {
  get amountInvalid() {
    return translate("dataImportErrors.incomeExpenseImportError.amountInvalid");
  },
  billRefFirstRowPlaceholder: (
    billRef: string,
    rowNumber: number,
    columns: string[],
  ) =>
    translate(
      "dataImportErrors.incomeExpenseImportError.billRefFirstRowPlaceholder",
      {
        billRef,
        rowNumber: String(rowNumber),
        columns: columns.map(localizeImportColumn).join("、"),
      },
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
        columns: columns.map(localizeImportColumn).join("、"),
      },
    ),
  get paymentCountMismatch() {
    return translate(
      "dataImportErrors.incomeExpenseImportError.paymentCountMismatch",
    );
  },
  get singlePaymentAmount() {
    return translate(
      "dataImportErrors.incomeExpenseImportError.singlePaymentAmount",
    );
  },
  get parentCategoryRequired() {
    return translate(
      "dataImportErrors.incomeExpenseImportError.parentCategoryRequired",
    );
  },
  get typeInvalid() {
    return translate("dataImportErrors.incomeExpenseImportError.typeInvalid");
  },
} as const;

export const importIncomeLinkErrorMessages = translatedMessages({
  featureDisabled: "dataImportErrors.importIncomeLinkError.featureDisabled",
  invalidCategory: "dataImportErrors.importIncomeLinkError.invalidCategory",
  pendingInvalid: "dataImportErrors.importIncomeLinkError.pendingInvalid",
  targetRequired: "dataImportErrors.importIncomeLinkError.targetRequired",
  targetInvalid: "dataImportErrors.importIncomeLinkError.targetInvalid",
  targetNotExpense: "dataImportErrors.importIncomeLinkError.targetNotExpense",
  targetUnexpected: "dataImportErrors.importIncomeLinkError.targetUnexpected",
  targetNotPending: "dataImportErrors.importIncomeLinkError.targetNotPending",
  targetSameGroup: "dataImportErrors.importIncomeLinkError.targetSameGroup",
  dependencyCycle: "dataImportErrors.importIncomeLinkError.dependencyCycle",
  multipleSheets: "dataImportErrors.importIncomeLinkError.multipleSheets",
  targetNotImported: "dataImportErrors.importIncomeLinkError.targetNotImported",
  systemCategoryMissing:
    "dataImportErrors.importIncomeLinkError.systemCategoryMissing",
  currencyInvalid: "dataImportErrors.importIncomeLinkError.currencyInvalid",
  rateMissing: "dataImportErrors.importIncomeLinkError.rateMissing",
});

export const transferImportErrorMessages = {
  get amountInvalid() {
    return translate("dataImportErrors.transferImportError.amountInvalid");
  },
  get targetAmountRequired() {
    return translate(
      "dataImportErrors.transferImportError.targetAmountRequired",
    );
  },
  get targetAmountInvalid() {
    return translate(
      "dataImportErrors.transferImportError.targetAmountInvalid",
    );
  },
  get targetAmountMismatch() {
    return translate(
      "dataImportErrors.transferImportError.targetAmountMismatch",
    );
  },
  get feeAmountInvalid() {
    return translate("dataImportErrors.transferImportError.feeAmountInvalid");
  },
  get fromAccountCurrencyInvalid() {
    return translate(
      "dataImportErrors.transferImportError.fromAccountCurrencyInvalid",
    );
  },
  get fromAccountRequired() {
    return translate(
      "dataImportErrors.transferImportError.fromAccountRequired",
    );
  },
  get sameAccount() {
    return translate("dataImportErrors.transferImportError.sameAccount");
  },
  get toAccountCurrencyInvalid() {
    return translate(
      "dataImportErrors.transferImportError.toAccountCurrencyInvalid",
    );
  },
  get toAccountRequired() {
    return translate("dataImportErrors.transferImportError.toAccountRequired");
  },
  get typeInvalid() {
    return translate("dataImportErrors.transferImportError.typeInvalid", {
      transferTypeValue: String(transferTypeValue),
    });
  },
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
  get holderMappingInvalid() {
    return translate(
      "dataImportErrors.dataImportExecutionError.holderMappingInvalid",
    );
  },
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
  get newPlaceholderNameConflict() {
    return translate(
      "dataImportErrors.dataImportExecutionError.newPlaceholderNameConflict",
    );
  },
  get rowFailed() {
    return translate("dataImportErrors.dataImportExecutionError.rowFailed");
  },
  get photoUploadFailed() {
    return translate(
      "dataImportErrors.dataImportExecutionError.photoUploadFailed",
    );
  },
} as const;

/** 随手记导入（#876）文件层面的问题。 */
export const suishoujiFileErrorMessages = {
  get fileUnreadable() {
    return translate("dataImportErrors.suishoujiFileError.fileUnreadable");
  },
  missingColumns: (sheet: string, columns: string[]) =>
    translate("dataImportErrors.suishoujiFileError.missingColumns", {
      sheet,
      columns: columns.join("」「"),
    }),
  renamedCategory: (name: string) =>
    translate("dataImportErrors.suishoujiFileError.renamedCategory", { name }),
  get notSuishoujiFile() {
    return translate("dataImportErrors.suishoujiFileError.notSuishoujiFile");
  },
} as const;

/** 后台导入（#1242）任务本身的问题。 */
export const importJobMessages = translatedMessages({
  alreadyRunning: "dataImportErrors.importJob.alreadyRunning",
  loadFailed: "dataImportErrors.importJob.loadFailed",
  notFound: "dataImportErrors.importJob.notFound",
  retryFailed: "dataImportErrors.importJob.retryFailed",
  failedRowsFailed: "dataImportErrors.importJob.failedRowsFailed",
  startFailed: "dataImportErrors.importJob.startFailed",
  stopFailed: "dataImportErrors.importJob.stopFailed",
  listFailed: "dataImportErrors.importJob.listFailed",
  undoFailed: "dataImportErrors.importJob.undoFailed",
  undoNotFinished: "dataImportErrors.importJob.undoNotFinished",
  undoExpired: "dataImportErrors.importJob.undoExpired",
  undoAccountArchived: "dataImportErrors.importJob.undoAccountArchived",
  uploadFailed: "dataImportErrors.importJob.uploadFailed",
});
