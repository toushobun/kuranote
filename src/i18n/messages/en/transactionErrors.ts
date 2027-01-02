import type { LocaleMessages } from "../../localeMessagesType";

export const transactionErrors = {
  transactionPayment: {
    paymentAccountDuplicate:
      "The same account cannot be chosen twice in one record.",
    paymentAmountRequired:
      "With multiple accounts, enter an amount for each account.",
    paymentCurrencyMismatch: "All accounts must use the same currency.",
    paymentMultiAccountDisabled:
      "Multi-account payments are off for this ledger. Turn them on in ledger settings before choosing multiple accounts.",
    paymentMultiAccountNotAllowed:
      "With multiple accounts, income and expense can't be mixed, and each account's direction must match the items.",
    paymentTotalMismatch: "The account amounts must add up to the items total.",
  },
  transactionValidationError: {
    accountInvalid: "Invalid account.",
    amountInvalid:
      "Amounts cannot be negative and can have up to two decimal places.",
    transferFeeAmountInvalid:
      "Invalid fee. Enter it in the source account's currency.",
    categoryInvalid: "Invalid category.",
    dateInvalid: "Invalid date and time.",
    merchantInvalid: "Invalid merchant.",
    noteTooLong: "Notes can be at most 2000 characters.",
    itemNoteTooLong:
      "Item notes can be at most {transactionItemNoteMaxLength} characters.",
    refundLinkInvalid: "The expense item linked to the refund is invalid.",
    reimbursementLinkInvalid: "The item to reimburse is invalid.",
    specialStatusInvalid:
      'Invalid special status. "Awaiting reimbursement" is only for expense items, and settled statuses are derived automatically from valid refund or reimbursement offsets.',
    typeInvalid: "Invalid record type.",
  },
  transactionTargetError: {
    updateInvalid: "Invalid item to edit.",
    voidInvalid: "Invalid item to delete.",
  },
  transactionAccessError: {
    itemNotFound: "The transaction item does not exist or was deleted.",
    operationFailed: "Transaction operation failed. Please try again later.",
    permissionDenied: "You don't have permission to do this.",
    recordNotFound: "The transaction does not exist or was deleted.",
  },
  transactionWriteError: {
    accountInvalid: "Invalid account info. Check it and try again.",
    amountInvalid: "Invalid amount format. Check it and try again.",
    transferFeeAmountInvalid:
      "Invalid fee. Enter it in the source account's currency.",
    categoryInvalid: "Invalid category info. Check it and try again.",
    dateInvalid: "Invalid transaction time. Check it and try again.",
    incomeLinkCategoryInvalid:
      "Only income items can be linked to reimbursements or refunds.",
    incomeLinkConflict:
      "One income item cannot be both a refund source and a reimbursement source.",
    incomeLinksCreateOnly:
      "Reimbursement links can only be set when creating an income transaction.",
    inputInvalid: "Invalid transaction details. Check it and try again.",
    itemsInvalid: "Invalid transaction items. Check it and try again.",
    linkedEditForbidden:
      "Transactions linked to reimbursements or refunds cannot be changed or deleted right now.",
    merchantInvalid: "Invalid merchant info. Check it and try again.",
    linkExchangeRateMissing:
      "No exchange rate is available, so an original expense in another currency cannot be linked.",
    refundAllocationInvalid:
      "Invalid refund amount. Choose the refund items again.",
    refundedItemInvalid:
      "The expense item linked to the refund is invalid. Choose again.",
    refundLinkConstraintInvalid:
      "Invalid refund link amount or item. Check it and try again.",
    refundLinkDuplicate:
      "A refund can be linked to only one expense item. Refresh and try again.",
    reimbursementItemUnavailable:
      "The item awaiting reimbursement was already handled or is not in this ledger. Refresh and try again.",
    reimbursementLinkExists:
      "This expense still has linked reimbursement income. Unlink it first.",
    typeInvalid: "Invalid transaction type. Check it and try again.",
  },
  transactionSpecialStatusError: {
    derivedStatusForbidden:
      "Settled statuses are determined automatically from valid refund or reimbursement offsets.",
    disabled: "Special status is not enabled for this ledger.",
    incomeLinkConflict:
      "One income item cannot be both a reimbursement and a refund.",
    incomeLinkIncomeOnly:
      "Reimbursement or refund links can only be set on income items.",
    incomeLinkSystemCategoryRequired:
      'Refunds must use the system category "Refund" and reimbursements must use "Reimbursement"; regular income cannot use system categories.',
    pendingReimbursementExpenseOnly:
      '"Awaiting reimbursement" is only for expense items.',
  },
  transactionLoadError: {
    dashboardSummaryLoadFailed:
      "Could not load this month's summary. Please try again later.",
    groupSummariesLoadFailed:
      "Could not load transaction groups. Please try again later.",
    incomeLinksLoadFailed:
      "Could not load income links. Please try again later.",
    itemsLoadFailed:
      "Could not load transaction items. Please try again later.",
    linkedItemLoadFailed:
      "Could not load the transaction item. Please try again later.",
    membersLoadFailed: "Could not load members. Please try again later.",
    multiAccountPaymentSettingLoadFailed:
      "Could not load the multi-account payment setting. Please try again later.",
    paymentsLoadFailed: "Could not load payments. Please try again later.",
    recordersLoadFailed:
      "Could not load who recorded it. Please try again later.",
    recordLoadFailed: "Could not load the transaction. Please try again later.",
    recordsLoadFailed: "Could not load transactions. Please try again later.",
    specialStatusSettingLoadFailed:
      "Could not load the special status setting. Please try again later.",
  },
  transactionLinkedEditError: {
    targetInvalid:
      "This original expense can no longer be linked. Choose again.",
    deleteForbidden:
      "This transaction has linked refund/reimbursement items. Unlink them before deleting.",
    inputInvalid:
      "Invalid link edit confirmation. Refresh the page and try again.",
    itemNotEditable:
      "This item is not a refund/reimbursement link that allows controlled editing.",
    itemsInvalid: "Invalid transaction items. Refresh the page and try again.",
    itemVersionConflict:
      "The transaction item was updated elsewhere. Refresh and try again.",
    linkBroken:
      "This category or type would break existing refund/reimbursement links.",
    specialStatusLocked:
      '"Awaiting reimbursement" and settled statuses cannot be changed directly. Unlink first to change the relationship.',
    unlinkRequired:
      "This change would break existing refund/reimbursement links. Unlink them first.",
    versionInvalid:
      "Linked item version info is missing or outdated. Refresh the page and try again.",
  },
  transactionActionError: {
    createFailed: "Could not add the transaction. Please try again later.",
    transferUpdateFailed:
      "Could not update the transfer. Please try again later.",
    typeInvalid: "Invalid transaction type. Refresh the page and try again.",
    updateFailed: "Could not update the transaction. Please try again later.",
    voidFailed: "Could not delete the transaction. Please try again later.",
  },
  queuedTransactionError: {
    inputInvalid: "The upload is incomplete. Discard it and record again.",
    ledgerChanged:
      "This record belongs to another ledger. Switch back to it and try again.",
    lookupFailed:
      "Could not confirm the upload result. Please try again later.",
  },
  transactionLinkedEditErrorTitles: {
    deleteForbidden: "Linked items can't be deleted",
  },
  balanceAdjustmentError: {
    archivedAccount:
      "This account was deleted, so the balance adjustment cannot be undone",
    archivedCreate:
      "This account was deleted, so balance changes cannot be imported.",
    amountInvalid:
      "Balance change amounts must be non-zero, under one trillion in absolute value, with up to two decimal places.",
    invalid: "Invalid balance adjustment. Refresh the page and try again.",
    updateFailed:
      "Could not update the balance adjustment. Please try again later.",
  },
  receiptAiError: {
    unavailable: "AI reading is temporarily unavailable.",
    failed: "AI reading failed.",
  },
  merchantEntryError: {
    invalid: "Invalid merchant entry query.",
    loadFailed: "Could not load merchant suggestions. Please try again later.",
  },
} as const satisfies LocaleMessages["transactionErrors"];
