import type { LocaleMessages } from "../../localeMessagesType";

export const dataImportExport = {
  page: {
    title: "Import & export",
    backToSettings: "Back to settings",
  },
  entry: {
    import: {
      title: "Import data",
    },
    suishouji: {
      title: "Import from Suishouji",
    },
    export: {
      title: "Export data",
    },
    history: {
      title: "Import history",
    },
  },
  dataTransferBack: {
    backToEntry: "Back to import & export",
    backToHistory: "Back to import history",
  },
  dataImportPage: {
    title: "Import data",
    loading: "Loading import page",
  },
  dataImportFileField: {
    description: "Excel files up to 300MB",
    chooseFileButton: "Choose file",
    reselectButton: "Choose again",
    checking: "Checking…",
    noFileSelected: "No file chosen",
  },
  dataImportResult: {
    balanceAdjustmentCountLabel: "{count} balance changes",
    incomeExpenseCountLabel: "{count} income & expense",
    transferCountLabel: "{count} transfers",
    photoCountLabel: "{count} photos",
    failureTitle: "{count} issues to fix",
    moreIssues: "{count} more",
    structuralTitle: "File structure",
    successTitle: "Ready to import",
    emptySummary: "Nothing to import",
    rowIssue: "Row {rows}: {reason}",
  },
  dataImportExecution: {
    startButton: "Start import",
    importingButton: "Preparing import…",
    photoPrepareProgress: "Compressing photos {done}/{total}, please wait",
    uploadingHint: "Uploading. You can leave this page once it's done",
    successTitle: "Imported {count}",
    partialTitle: "Imported {success}, {failed} not imported",
    failureTitle: "Nothing was imported",
    holderMissingCount: "{count} with unmatched holders",
    createdPlaceholderCount: "Created {count} pending members",
  },
  importJobHistory: {
    title: "Import history",
    loading: "Loading import history",
    empty: "No imports in the last 30 days",
    rowMeta: "{source} · {time}",
    today: "Today",
    yesterday: "Yesterday",
    chip: {
      completed: "All succeeded · {success}",
      failed: "Nothing imported",
      partial: "Partly failed · {failed}",
      preparing: "Preparing",
      running: "Importing {done}/{total}",
      stopped: "Stopped · {done}/{total}",
      undone: "Undone",
    },
  },
  dataImportHolderMapping: {
    title: "Confirm the matching member for {count} holders",
    cardTitle: '"{name}"',
    recordCount: "{count} records",
    ambiguousHint:
      "Several members in the ledger have this name. Choose the right one",
    selectLabel: "Match to",
    noHolderOption: "No holder",
    memberGroupLabel: "Members",
    newPlaceholderOption: 'Create pending member "{name}"',
    cancelButton: "Cancel import",
    confirmButton: "Continue import",
  },
  dataExportPage: {
    title: "Export data",
    scopeTitle: "What to export",
    dateRange: "Date range",
    dateSummary: "{start} – {end}",
    allDates: "All dates",
    unboundedDate: "Any",
    startDate: "Start date",
    endDate: "End date",
    invalidDateRange: "End date cannot be before start date",
    fallbackLedgerName: "Ledger",
    recordTypesTitle: "Record types",
    recordTypes: {
      normal: "Income & expense",
      transfer: "Transfers",
      balance_adjustment: "Balance changes",
    },
    button: "Export to Excel",
    includePhotos: "Include photos",
    photoSizeHint: "Files with photos are larger and take longer to export.",
    photoProgress: "Preparing photos {done}/{total}",
    success: "Started downloading {fileName}",
    failureTitle: "Export failed",
    loading: "Loading export page",
  },
  dataImportFormatDescription: {
    title: "View file format requirements",
    fileTypeHint:
      'Sheet names must be "Income & Expense", "Transfers", or "Balance changes".',
    unknownColumnHint:
      "Column names must exactly match the list below; extra columns cause errors.",
    holderColumnHint:
      "Each account can have zero (empty) or one holder name. For multiple accounts, holders match by semicolon position; you can leave the whole cell or some positions empty.",
    merchantColumnHint:
      '"Merchant" can be empty; those records are imported with no merchant.',
    recorderColumnHint:
      'The "Recorded by" column is not read; imported records are recorded by the current account.',
    billRefHint:
      'Among rows with the same "Bill ref", every row after the first can use "-" for date, account, account holder, account currency, account type, payment amount, merchant, merchant group, and note to inherit the first row (or repeat the same values). Income and expense items with the same non-empty bill ref are merged into one record; rows with an empty bill ref are separate records.',
    accountTypeColumnHint:
      'The "Account type" column ("Source account type" and "Destination account type" on the Transfers sheet) is required; later rows of a bill can use "-" to inherit the first row. Allowed values: {accountTypes}. Existing accounts are matched by name, holder, currency, and type (names are case-insensitive); if none matches, a new account of that type is created.',
    splitPaymentHint:
      'Multiple accounts are only supported when all items are expenses in the same currency. Account, account holder, account type, and payment amount are matched by position using semicolons (full- or half-width), with the same count; surrounding spaces are trimmed. Payment amounts must be non-negative (0 allowed), add up to the expense total, and accounts cannot repeat. Write only one account currency. Example: account "Gift card; Credit card", holder "; Alex", type "Other; Credit card", payment amount "2000; 1500", totaling 3500. With a single account, leave the payment amount empty; account names cannot contain semicolons.',
    balanceAdjustmentHint:
      '"Balance changes" amounts are signed differences: positive increases the balance, negative decreases it, and 0 is not allowed. Sheets are imported in the order income & expense, transfers, balance changes.',
    incomeLinkHint:
      'Enter "Yes" in "Awaiting reimbursement" to mark it as awaiting reimbursement. In "Original expense row", enter the row number (counting the header) of the original expense item on the same "Income & Expense" sheet.',
    photoColumnHint:
      'You can add "Photo 1"–"Photo 5" columns at the end of the "Income & Expense" sheet and insert images into those cells; multi-row bills can only have photos on the first row.',
    transferAmountHint:
      "Cross-currency transfers need a received amount; for the same currency, leave it empty or equal to the amount. The fee is optional and uses the source account currency.",
    incomeExpenseColumnsTitle: '"Income & Expense" sheet columns (* required)',
    balanceAdjustmentColumnsTitle:
      '"Balance changes" sheet columns (* required)',
    transferColumnsTitle: '"Transfers" sheet columns (* required)',
  },
  importJobPage: {
    pageTitle: "Import progress",
    loading: "Loading import progress",
    sourceLabels: {
      excel: "Excel import",
      suishouji: "Suishouji import",
    },
    startedAt: "{source} · started {time}",
    statusLabels: {
      completed: "All succeeded",
      failed: "Nothing imported",
      partial: "Partly failed",
      preparing: "Preparing",
      running: "Importing",
      stopped: "Stopped",
      undone: "Undone",
    },
    progress: "{done} / {total}",
    successCount: "{count} succeeded",
    failureCount: "{count} failed",
    photoProgress: "Photos {done} / {total}",
    leaveHint: "You can leave; the import continues in the background",
    stopButton: "Stop import",
    stopPending: "Stopping…",
    stopConfirmTitle: "Stop the import?",
    stopConfirmBody:
      "Records already imported are kept; the rest won't be imported.",
    stopConfirmButton: "Stop",
    stopSecondTitle: "Really stop?",
    stopSecondBody:
      "Once stopped, it can't continue; you'll need to import the file again for the rest.",
    stopSecondButton: "Stop import",
    stopSettlingHint: "Stopping…",
    stoppedTitle: "Stopped. Imported {success} / {total}",
    runningCardTitle: "Importing in the background",
    retryableTag: "Can retry now",
    retryableHint: "Retried automatically {count} times",
    needsFixTag: "Needs fixing first",
    needsFixHint: "Fix it in the app, or edit the file",
    retryButton: "Retry {count} failed",
    retryPending: "Retrying…",
    downloadFailedButton: "Download failed rows",
    downloadFailedPending: "Preparing…",
    failedRowsHint:
      "The file includes the failure reasons. Fix them and import it directly",
    failedRowsFileName: "{baseName}_failed_rows.xlsx",
    downloadFailed:
      "Could not download the failed rows. Please try again later.",
    detailTitle: "Import details",
    undoButton: "Undo this import",
    undoLoading: "Loading…",
    undoConfirmTitle: "Undo this import?",
    undoConfirmBody:
      "{photoCountPresent, select, false {The {recordCount} records from this import will be deleted and account balances restored.} other {The {recordCount} records and {photoCount} photos from this import will be deleted and account balances restored.}}{editedCountPresent, select, false {} other { {editedCount} of them were edited after import and will also be deleted.}}{linkedCountPresent, select, false {} other { {linkedCount} refunds or reimbursements linked to these expenses will also be deleted.}} Accounts, merchants, and categories created by the import are kept. This cannot be undone.",
    undoConfirmButton: "Undo",
    undoSecondTitle: "Really undo?",
    undoSecondBody: "{count} records will be deleted and cannot be restored.",
    undoSecondButton: "Undo import",
    undoWindowHint:
      "You can undo within {minutes} minutes after the import finishes",
    undoPending: "Undoing…",
    undoneTitle: "Import undone",
    undoneHint: "Account balances have been restored.",
  },
  dataImportAccountType: {
    required: "{column} is required. Allowed values: {accountTypes}.",
    invalid:
      '{column} "{value}" is not recognized. Allowed values: {accountTypes}.',
  },
  suishoujiImport: {
    title: "Import from Suishouji",
    loading: "Loading Suishouji import page",
    fileDescription:
      "Export an Excel file from the Suishouji app (images allowed); it is checked automatically once chosen.",
    sheetCounts: {
      expense: "{count} expenses",
      income: "{count} income",
    },
    transferPhotosHint: "{count} transfer photos won't be imported",
    renamedCategoriesHint:
      'Categories "{names}" share names with system categories and will be imported with " (Suishouji)" added',
    merchant: {
      title: "Merchants",
      columnCount: "Merchant column filled",
      noteCount: "Merchant found in note",
      noneCount: "No merchant",
      adjust: "Adjust",
      count: "{count}",
      candidateHint:
        '{count} of them may have a merchant in the note. Tap "Adjust" to check',
      noMerchantTitle: "{count} without a merchant",
      importAsNone: "Import with no merchant",
      fixInFile: "Don't import yet; I'll add merchants in the file",
      fixHint:
        'In the file exported from Suishouji, fill in the "Merchant" column for the rows below, then tap "Choose again" above.',
      rowLabel: "{sheet} row {rowNumber}",
      emptyNote: "(no note)",
      showAll: "Show all {count}",
      similarTitle: "Similarly spelled merchants",
      similarCount: "{count} groups",
      similarStatus:
        "{mergedPresent, select, false {Can be merged into one merchant on import} other {{restPresent, select, false {Merged {merged} groups} other {Merged {merged} groups; {rest} not merged}}}}",
    },
    similarMerchantDrawer: {
      title: "Similarly spelled merchants",
      close: "Close",
      mergeLabel: "Merge into one merchant",
      mergeAriaLabel: "Merge {names}",
      nameTitle: "Name after merging",
      count: "{count}",
      existing: "Already in ledger",
      confirm: "OK",
    },
    noteMerchantDrawer: {
      title: "Merchants in notes",
      close: "Close",
      knownTitle: "Known merchants",
      candidateTitle: "Possible merchants ({count} in total)",
      selectAll: "Select all",
      selectNone: "Select none",
      count: "{count}",
      example:
        '"{note}" → {restNotePresent, select, true {note "{restNote}"} other {note left empty}}',
      checkboxLabel: 'Treat "{name}" as a merchant',
      editName: "Rename merchant: {name}",
      editTitle: "Rename merchant",
      nameLabel: "Merchant name",
      nameRequired: "Merchant name is required",
      cancel: "Cancel",
      confirm: "OK",
    },
    crossCurrencyTransfers: {
      title: "{count} cross-currency transfers",
      rowLabel: "Transfer row {rowNumber}",
      sourceAmount: "Sent {amount}",
      targetAmount: "Received {amount}",
      rateMissing: "No exchange rate found. Choose the file again and retry",
    },
    project: {
      title: '{count} records have a "Project"',
      toNote: "Add to note",
      discard: "Don't import",
    },
    photos: {
      title: "Also import photos",
      hint: "The file has {count} photos; importing takes longer",
    },
    accounts: {
      title: "Account types",
      typeLabel: 'Account type of "{name}"',
    },
    fixFileButton: "Choose the file again after adding merchants",
  },
} as const satisfies LocaleMessages["dataImportExport"];
