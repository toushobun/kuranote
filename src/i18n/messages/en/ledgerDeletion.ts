import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerDeletion = {
  title: "Delete ledger",
  impactTitle: 'Delete "{name}"?',
  counts: "This permanently deletes {parts}",
  items: "{count, number} items",
  accounts: "{count, number} accounts",
  merchants: "{count, number} merchants",
  members:
    "{namesCount} members ({names}) will be removed and lose all data in this ledger",
  unnamedMember: "Unnamed user",
  placeholders: "{namesCount} pending members ({names}) will also be deleted",
  impactLoading: "Checking what will be deleted…",
  impactUnavailable:
    "Could not check what will be deleted. Please try again later.",
  invitations: "Unaccepted invite links will stop working",
  irreversible: "This cannot be undone",
  backup: "We recommend exporting a backup before deleting",
  export: "Go to export",
  switchBeforeExport:
    "Export only works for the current ledger. Switch to this ledger first, then go to Data export in Settings.",
  continue: "Continue",
  cancel: "Cancel",
  confirmationTitle: "Type the ledger name to confirm",
  confirmationDescription:
    'Type <strong>"{name}"</strong> to permanently delete this ledger.',
  nameLabel: "Ledger name",
  matched: "Ledger name matches",
  permanentDelete: "Delete permanently",
  back: "Back",
  pendingHint: "Deleting the ledger, please wait…",
  failure: "Could not delete the ledger",
} as const satisfies LocaleMessages["ledgerDeletion"];
