import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerSettingsErrors = {
  ledgerSettingsError: {
    deleteForbidden: "Only the ledger owner can delete this ledger.",
    deleteNotCompleted:
      'Use "Abandon setup" for a ledger that is still being set up.',
    deleteNameMismatch: "The ledger name does not match. Please check it.",
    deleteFailed: "Could not delete the ledger. Please try again later.",
    deleteImpactFailed:
      "Could not check what will be deleted. Please try again later.",
    currencyInvalid:
      "The default currency must be 3 uppercase letters, e.g. JPY.",
    displayNameRequired: "Enter your nickname for this ledger.",
    displayNameTooLong:
      "Your nickname for this ledger can be at most 100 characters.",
    ledgerInvalid: "Invalid ledger.",
    memberInvalid: "Invalid member.",
    multiAccountPaymentHasRecords:
      "Some records still use multiple accounts. Change them to a single account before turning this off.",
    permissionDenied:
      "You don't have permission to change this ledger or its members.",
    roleInvalid: "Invalid member role.",
    specialStatusHasActiveItems:
      "Some items still have refund/reimbursement links or are being reimbursed. Finish them before turning this off.",
    updateFailed:
      "Could not save ledger settings. Check the details and try again later.",
  },
  ledgerSettingsLoadError: {
    ledgerLoadFailed: "Could not load ledger info. Please try again later.",
    memberDisplaySettingsLoadFailed:
      "Could not load member display settings. Please try again later.",
    memberProfilesLoadFailed:
      "Could not load member profiles. Please try again later.",
    memberRoleInvalid: "Member data is malformed. Please try again later.",
    memberRoleLoadFailed:
      "Could not load member roles. Please try again later.",
    membersLoadFailed: "Could not load members. Please try again later.",
  },
  ledgerSettingsWriteError: {
    baseSettingsUpdateFailed:
      "Could not save ledger settings. Please try again later.",
    memberSettingsUpdateFailed:
      "Could not save member settings. Please try again later.",
  },
} as const satisfies LocaleMessages["ledgerSettingsErrors"];
