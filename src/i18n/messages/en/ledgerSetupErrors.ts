import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerSetupErrors = {
  ledgerSetupError: {
    hasMembers:
      "This ledger already has other members or invites, so setup cannot be abandoned.",
    hasTransactions:
      "This ledger already has transactions, so setup cannot be abandoned.",
    regionMismatch:
      "Your region changed. Please review your setup progress again.",
    regionRequired: "Choose where you mainly live.",
    draftInvalid: "The setup progress is invalid. Please try again.",
    draftTooLarge:
      "The setup progress is too large. Select fewer items and try again.",
    inProgressExists:
      "You have a ledger that is not finished yet. Continue setting it up first.",
    notFound: "The ledger being set up does not exist or cannot be accessed.",
    notInProgress: "This ledger is already set up.",
    payloadInvalid:
      "The setup details are invalid. Go back, check them, and try again.",
    stepInvalid: "Invalid setup step. Please try again.",
    conflict:
      "The ledger draft was changed on another page. Keep your input here, reopen the latest progress, and try again.",
    templateOutdated: "The presets were updated. Please review them again.",
  },
  ledgerSetupLoadError: {
    defaultCategoriesLoadFailed:
      "Could not load default categories. Please try again later.",
    inviteMembersLoadFailed:
      "Could not load invited members. Please try again later.",
    loadFailed:
      "Could not load the ledger being set up. Please try again later.",
  },
  ledgerSetupWriteError: {
    abandonFailed: "Could not abandon setup. Please try again later.",
    completeFailed:
      "Could not finish setting up the ledger. Please try again later.",
    draftSaveFailed: "Could not save setup progress. Please try again later.",
  },
} as const satisfies LocaleMessages["ledgerSetupErrors"];
