import type { LocaleMessages } from "../../localeMessagesType";

export const accountErrors = {
  accountError: {
    balanceInvalid:
      "Current balance must be a number under one trillion in absolute value, with up to two decimal places.",
    adjustmentNoteInvalid:
      "Balance adjustment notes can be at most 2000 characters.",
    accountInvalid: "Invalid account.",
    accountNotFound: "The account does not exist or was deleted.",
    archiveFailed: "Could not delete the account. Please try again later.",
    createFailed: "Could not add the account. Please try again later.",
    currencyInvalid: "Currency must be 3 uppercase letters, e.g. JPY.",
    currencyLocked:
      "This account has transactions, so its currency cannot be changed.",
    holderChanged:
      "Someone else changed the account holder. Refresh the page and choose the holder again.",
    holderIdentityInvalid:
      "The holder can only be one member or one pending member.",
    holderInvalid:
      "The account holder must be an active member of this ledger.",
    holderTooMany: "You can choose only one account holder.",
    initialBalanceInvalid:
      "Opening balance must be a number with up to two decimal places.",
    ledgerInvalid:
      "This ledger does not exist, is deactivated, or you cannot access it.",
    nameDuplicate:
      "This ledger already has an account with that name for the same type, currency, and holder (case-insensitive). Please rename it.",
    nameRequired: "Enter an account name.",
    permissionDenied: "Only the ledger owner or admins can manage accounts.",
    placeholderAlreadyClaimed:
      "The selected pending member has already been claimed. Choose the holder again.",
    placeholderNotFound:
      "The selected pending member was deleted. Choose the holder again.",
    placeholderUnavailable:
      "The selected pending member was claimed or deleted. Choose the holder again.",
    rateLoadFailed: "Could not load account exchange rates",
    cardLastDigitsInvalid: "Card last digits must be 4 numbers, up to 10.",
    typeInvalid: "Invalid account type.",
    updateFailed: "Could not update the account. Please try again later.",
  },
  accountLoadError: {
    holderUsersLoadFailed:
      "Could not load holder profiles. Please try again later.",
    holdersLoadFailed:
      "Could not load account holders. Please try again later.",
    ledgerLoadFailed: "Could not load ledger info. Please try again later.",
    listLoadFailed: "Could not load accounts. Please try again later.",
    lookupFailed: "Could not check the account. Please try again later.",
    memberDisplaySettingsLoadFailed:
      "Could not load member display settings. Please try again later.",
    memberRoleInvalid: "Member data is malformed. Please try again later.",
    membersLoadFailed: "Could not load members. Please try again later.",
    summariesLoadFailed: "Could not load account info. Please try again later.",
    transactionUsageLoadFailed:
      "Could not check account transactions. Please try again later.",
  },
} as const satisfies LocaleMessages["accountErrors"];
