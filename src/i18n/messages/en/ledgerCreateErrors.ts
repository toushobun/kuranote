import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerCreateErrors = {
  ledgerCreateError: {
    authRequired: "Your session has expired. Please log in again.",
    createFailed:
      "Could not create the ledger. Check the details and try again later.",
    currencyInvalid: "Invalid default currency.",
    displayColorInvalid: "Invalid color.",
    displayNameRequired: "Enter your display name.",
    displayNameTooLong: "Your display name can be at most 100 characters.",
    nameRequired: "Enter a ledger name.",
    nameTooLong: "Ledger name can be at most 100 characters.",
    userInactive: "This account is not available. Contact the administrator.",
  },
  ledgerCreateLoadError: {
    userProfileLoadFailed:
      "Could not load your profile. Please try again later.",
  },
  ledgerCreateWriteError: {
    createFailed: "Could not create the ledger. Please try again later.",
  },
} as const satisfies LocaleMessages["ledgerCreateErrors"];
