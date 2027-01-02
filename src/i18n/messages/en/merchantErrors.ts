import type { LocaleMessages } from "../../localeMessagesType";

export const merchantErrors = {
  merchantError: {
    merchantPresetInvalid:
      "The preset merchants changed or don't match the ledger currency. Reopen and choose again.",
    merchantPresetLoadFailed:
      "Could not load preset merchants. Please try again later.",
    merchantPresetAddFailed:
      "Could not add preset merchants. Please try again later.",
    aliasDuplicate:
      "This merchant alias already exists. Change it and try again.",
    aliasInvalid: "Invalid merchant alias.",
    aliasTooLong: "Merchant aliases can be at most 100 characters.",
    archiveFailed: "Could not delete the merchant. Please try again later.",
    createFailed:
      "Could not add the merchant. Check whether the name is already used, or try again later.",
    ledgerInvalid:
      "This ledger does not exist, is deactivated, or you cannot access it.",
    merchantAliasListFailed:
      "Could not load merchant aliases. Please try again later.",
    merchantAliasReadFailed:
      "Could not load the merchant alias. Please try again later.",
    merchantInvalid: "Invalid merchant.",
    merchantListFailed: "Could not load merchants. Please try again later.",
    merchantMergeFailed:
      "Could not merge merchants. One of them may have been deleted or merged. Refresh and try again.",
    merchantMergeInvalid: "Choose another merchant to merge with.",
    merchantMergeNameInvalid:
      "The merged name must be one of the two merchant names.",
    merchantMergeNoteTooLong:
      "The two merchant notes together exceed {merchantNoteMaxLength} characters. Shorten them before merging.",
    merchantMergeOptionsLoadFailed:
      "Could not load merchants. Please try again later.",
    merchantReadFailed: "Could not load merchant info. Please try again later.",
    merchantTagArchiveFailed:
      "Could not delete the group. Please try again later.",
    merchantTagCreateFailed:
      "Could not add the group. Check whether the name is already used, or try again later.",
    merchantTagIconInvalid: "Choose a group icon.",
    merchantTagInvalid:
      "This merchant group does not exist or is no longer available.",
    merchantTagListFailed:
      "Could not load merchant groups. Please try again later.",
    merchantTagNameRequired: "Enter a group name.",
    merchantTagNameTooLong: "Group name can be at most 100 characters.",
    merchantOrderInvalid: "Invalid merchant order.",
    merchantTagOrderInvalid: "Invalid group order.",
    merchantReorderFailed:
      "Could not save merchant order. Please try again later.",
    merchantTagReorderFailed:
      "Could not save group order. Please try again later.",
    merchantSetInvalid:
      "The merchant list changed. Refresh the page and try again.",
    merchantTagSetInvalid:
      "The group list changed. Refresh the page and try again.",
    merchantTagUpdateFailed:
      "Could not update the group. Check whether the name is already used, or try again later.",
    nameDuplicate:
      "The ledger already has a merchant with that name. Choose another name.",
    nameRequired: "Enter a merchant name.",
    nameTooLong: "Merchant name can be at most 100 characters.",
    noteTooLong: "Notes can be at most {merchantNoteMaxLength} characters.",
    permissionDenied: "Only the ledger owner or admins can manage merchants.",
    updateFailed:
      "Could not update the merchant. Check whether the name is already used, or try again later.",
  },
  merchantLoadError: {
    listLoadFailed: "Could not load merchants. Please try again later.",
    loadFailed: "Could not load the merchant. Please try again later.",
  },
  merchantWriteError: {
    createFailed: "Could not add the merchant. Please try again later.",
    updateFailed: "Could not update the merchant. Please try again later.",
  },
} as const satisfies LocaleMessages["merchantErrors"];
