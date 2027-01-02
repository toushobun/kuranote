import type { LocaleMessages } from "../../localeMessagesType";

export const recurringErrors = {
  recurringError: {
    inputInvalid: "This recurring entry is incomplete. Check it before saving.",
    autoIncomplete: "Automatic entries need both an amount and items.",
    autoUnavailable:
      "It includes a deleted category, account, or merchant. Please choose again.",
    loadFailed: "Could not load recurring entries. Please try again later.",
    notFound: "This recurring entry was not found.",
    saveFailed: "Could not save. Please try again later.",
    deleteFailed: "Could not delete. Please try again later.",
    forbidden: "You do not have permission to change this recurring entry.",
    occurrenceFailed: "Operation failed. Please try again later.",
  },
} as const satisfies LocaleMessages["recurringErrors"];
