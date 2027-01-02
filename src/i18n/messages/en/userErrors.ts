import type { LocaleMessages } from "../../localeMessagesType";

export const userErrors = {
  ledgerDisplayNameConflict: {
    detail: '"{ledgerName}": {reason}',
    message:
      "This nickname can't be used in the following ledgers, so it was not changed. {details}. Choose another nickname or uncheck these ledgers.",
  },
  userError: {
    avatarFileTooLarge:
      "Profile pictures can be at most {sizeMb}MB. Try another image.",
    avatarFileRequired: "Choose a profile picture.",
    avatarFileTypeUnsupported: "Only JPEG, PNG, or WebP images are supported.",
    avatarImageUnreadable: "Cannot read this image. Try another one.",
    avatarUpdateFailed:
      "Could not change your picture. Please try again later.",
    avatarUploadFailed:
      "Could not upload your picture. Please try again later.",
    avatarUrlHttpsRequired: "The picture URL must use HTTPS.",
    avatarUrlInvalid: "The picture URL must be a valid HTTPS URL.",
    displayNameLedgerInvalid: "Invalid ledger. Refresh the page and try again.",
    displayNameLedgerPermissionDenied:
      "Your nickname cannot be synced to some ledgers. Refresh the page and try again.",
    displayNameRequired: "Enter a nickname.",
    displayNameTooLong:
      "Nickname can be at most {displayNameMaxLength} characters.",
    displayNameUpdateFailed:
      "Could not save your nickname. Please try again later.",
    ledgerDisplayNamesLoadFailed:
      "Could not load ledger nicknames. Please try again later.",
    profileInvalid: "Your profile data is malformed. Please try again later.",
    profileLoadFailed: "Could not load your profile. Please try again later.",
    profileNotFound: "Profile not found.",
    profileUpdateFailed:
      "Could not update your profile. Please try again later.",
    profileUpdateRequired: "Provide at least one profile field to update.",
    scopeMismatch: "You can't change another user's profile.",
    transactionColorSchemeInvalid:
      "Choose a valid income/expense color scheme.",
    transactionColorSchemeUpdateFailed:
      "Could not save the color scheme. Please try again later.",
    pickerColumnsInvalid: "Items per row must be 3–6.",
    pickerFrequentCountInvalid: "Frequent items shown must be 3–24.",
    pickerColumnsUpdateFailed:
      "Could not save the display count. Please try again later.",
    homeGreetingSettingsInvalid: "Choose valid greeting settings.",
    homeGreetingSettingsUpdateFailed:
      "Could not save greeting settings. Please try again later.",
    ownEntryTimeSpanLoadFailed:
      "Could not load your entry history. Please try again later.",
    localeInvalid: "Choose a valid language.",
    localeUpdateFailed: "Could not save the language. Please try again later.",
    themeKeyInvalid: "Choose a valid theme.",
    themeKeyUpdateFailed: "Could not save the theme. Please try again later.",
    userInactive: "This user is deactivated.",
  },
  ledgerDisplayNameConflictReasons: {
    display_name_placeholder_conflict:
      "The ledger has a pending member with the same name",
  },
} as const satisfies LocaleMessages["userErrors"];
