import type { LocaleMessages } from "../../localeMessagesType";

export const dataImportErrors = {
  dataImportError: {
    executionFailed: "Import failed. Please try again later.",
    executionInvalid:
      "The import file or progress changed. Check the format again before importing.",
    fileTooLarge: "Files can be at most 300MB.",
    holderMappingConflict:
      "The holder mapping conflicts with the ledger's current members or pending members. Check it again before importing.",
    ledgerInvalid:
      "This ledger does not exist, is deactivated, or you cannot access it.",
    referenceInvalid: "The import references invalid base data.",
    validationFailed: "Could not check the file. Please try again later.",
  },
  importStructuralError: {
    fileTypeUnsupported: "Only Excel files are supported.",
    fileUnreadable:
      "The file could not be read. Make sure it is a valid, undamaged Excel file.",
    missingRequiredColumns:
      'The "{sheetLabel}" sheet is missing required columns: {columns}.',
    sheetNotFound:
      'No "Income & Expense", "Transfers", or "Balance changes" sheet was found, so nothing can be imported.',
    unknownColumns:
      'The "{sheetLabel}" sheet has unrecognized columns: {columns}. Check the column names.',
    workbookEmpty: "The file is empty or has no recognizable sheets.",
  },
  importPhotoValidation: {
    invalidPosition:
      'Images must be in data rows of the "Photo 1"–"Photo 5" columns.',
    duplicate:
      "Only one image can be placed in the same photo column of a row.",
    unreadable: "The image could not be read. Replace it and try again.",
    notFirstRow:
      "Photos for a bill can only be placed in the group's first row.",
    multipleIncomeExpenseSheets:
      'With photos, keep only one "Income & Expense" sheet, otherwise images cannot be matched to records.',
    unsupportedSheet:
      'Receipt photos can only go in the "Photo 1"–"Photo 5" columns of the "Income & Expense" sheet.',
  },
  importRowError: {
    accountRequired: "Account is required.",
    currencyInvalid: "Account currency must be a 3-letter code, e.g. CNY.",
    dateInvalid: "Invalid date format. Use YYYY-MM-DD HH:MM:SS.",
    holderInvalid:
      "Enter zero or one account holder name; multiple holders are not supported.",
    noteTooLong: "Notes can be at most {importNoteMaxLength} characters.",
  },
  balanceAdjustmentImportError: {
    amountInvalid:
      "Amount must be a non-zero number under one trillion in absolute value, with up to two decimal places.",
    typeInvalid: 'Transaction type must be "Balance change".',
  },
  incomeExpenseImportError: {
    amountInvalid:
      "Amount must be a non-negative number with up to two decimal places.",
    billRefFirstRowPlaceholder:
      'Row {rowNumber} is the first row of bill "{billRef}", so {columns} cannot be "-". Enter the actual value.',
    billRefSharedMismatch:
      'Rows {firstRowNumber} and {rowNumber} of bill "{billRef}" differ in {columns}, so they cannot be merged into one transaction.',
    paymentCountMismatch:
      "The number of accounts, holders, account types, and payment amounts must match (the holder cell can be left empty).",
    singlePaymentAmount:
      "With only one account, leave the payment amount empty.",
    parentCategoryRequired: "Main category is required.",
    typeInvalid: 'Transaction type must be "Expense" or "Income".',
  },
  importIncomeLinkError: {
    featureDisabled:
      "Refunds and reimbursements are off for this ledger. Turn them on in ledger settings before importing.",
    invalidCategory:
      '"Special income" is only for income items, and its subcategory must be "Refund" or "Reimbursement"; other categories cannot use reserved system names.',
    pendingInvalid:
      '"Awaiting reimbursement" must be "Yes" on an expense item, or left empty.',
    targetRequired:
      'Refunds and reimbursements need an "Original expense row".',
    targetInvalid:
      '"Original expense row" must be a whole row number greater than 1.',
    targetNotExpense:
      '"Original expense row" must point to an expense item on the same income & expense sheet.',
    targetUnexpected:
      'Only refunds or reimbursements can have an "Original expense row".',
    targetNotPending:
      'The original expense of a reimbursement must have "Awaiting reimbursement" set to "Yes".',
    targetSameGroup: "Cannot link to an expense in the same bill.",
    dependencyCycle:
      "Bills link to each other in a cycle, so the import order cannot be determined.",
    multipleSheets:
      'With refund or reimbursement links, there can be only one "Income & Expense" sheet.',
    targetNotImported:
      "The original expense item is unavailable. It may not have been imported or could not be read.",
    systemCategoryMissing:
      "This ledger is missing the system category for refunds or reimbursements.",
    currencyInvalid:
      "Conversion between the refund/reimbursement currency and the original expense currency is not supported.",
    rateMissing:
      "No exchange rate is available for that date between the refund/reimbursement and the original expense.",
  },
  transferImportError: {
    amountInvalid:
      "Amount must be greater than 0 and match the currency's precision.",
    targetAmountRequired:
      "Transfers between currencies need a received amount.",
    targetAmountInvalid:
      "Received amount must be greater than 0 and match the currency's precision.",
    targetAmountMismatch:
      "For same-currency transfers, the received amount must equal the amount.",
    feeAmountInvalid:
      "Fee must be greater than 0 and match the source account currency's precision.",
    fromAccountCurrencyInvalid:
      "Source account currency must be a 3-letter code, e.g. CNY.",
    fromAccountRequired: "Source account is required.",
    sameAccount: "Source and destination accounts cannot be the same.",
    toAccountCurrencyInvalid:
      "Destination account currency must be a 3-letter code, e.g. CNY.",
    toAccountRequired: "Destination account is required.",
    typeInvalid: 'Transaction type must be "{transferTypeValue}".',
  },
  dataImportExecutionError: {
    newPlaceholderMemberConflict:
      '{namesPresent, select, true {"{names}" has the same name as a ledger member and cannot be created as a pending member. Choose that member in the holder mapping instead.} other {A pending member to create has the same name as a ledger member. Choose that member in the holder mapping instead.}}',
    accountAmbiguous:
      'The ledger has several accounts named "{name}" with the same holder, currency, and type, so it cannot tell which to use.',
    childCategoryRequired:
      'Main category "{parentName}" has no subcategory; this record needs a subcategory.',
    holderAmbiguous:
      'The ledger has several members named "{name}", so the account holder cannot be determined.',
    holderMappingInvalid:
      "The holder mapping includes members or pending members not in this ledger (they may have joined or been deleted). Check the format again before importing.",
    holderMissingWarning:
      'No active member named "{name}" was found, so this record was imported with no holder.',
    merchantAmbiguous:
      'Several merchants match "{name}", so it cannot tell which to use.',
    newPlaceholderNameConflict:
      "The ledger already has a pending member with that name. Choose that pending member in the holder mapping.",
    rowFailed: "This record could not be imported. Please try again later.",
    photoUploadFailed:
      "This record's receipt photo failed to upload, so the record was not created.",
  },
  suishoujiFileError: {
    fileUnreadable:
      "The file could not be read. Make sure it is a valid, undamaged Excel file.",
    missingColumns:
      'The "{sheet}" sheet is missing the "{columns}" column. Use the original file exported from Suishouji.',
    renamedCategory: "{name} (Suishouji)",
    notSuishoujiFile:
      "The Expense, Income, Transfer, and Balance change sheets exported by Suishouji were not found. Make sure the file was exported from Suishouji.",
  },
  importJob: {
    alreadyRunning:
      "An import is already running for this ledger. Wait for it to finish first.",
    loadFailed: "Could not load import progress. Please try again later.",
    notFound: "This import was not found. It may have been deleted.",
    retryFailed: "Could not start the retry. Please try again later.",
    failedRowsFailed: "Could not load failed rows. Please try again later.",
    startFailed: "Could not start the import. Please try again later.",
    stopFailed: "Could not stop the import. Please try again later.",
    listFailed: "Could not load import history. Please try again later.",
    undoFailed:
      "Undo did not finish. Please try again later. Deleted records won't come back; undoing again continues where it left off.",
    undoNotFinished:
      "The import has not finished yet. You can undo it once it finishes.",
    undoExpired:
      "More than 30 minutes have passed since the import finished, so it cannot be undone. Fix any wrong records directly.",
    undoAccountArchived:
      "Records from this import use a deleted account. Restore the account before undoing.",
    uploadFailed:
      'Could not upload the import. Check your connection and tap "Start import" again.',
  },
} as const satisfies LocaleMessages["dataImportErrors"];
