import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerPlaceholderMemberErrors = {
  ledgerPlaceholderMemberError: {
    permission_denied:
      "Only the ledger owner or admins can manage pending members.",
    placeholder_create_failed:
      "Could not add the pending member. Please try again later.",
    placeholder_delete_failed:
      "Could not delete the pending member. Please try again later.",
    placeholder_in_use:
      "This pending member is still an account holder. Change the holder of those accounts to someone else or to no holder, then delete.",
    placeholder_load_failed:
      "Could not load pending members. Please try again later.",
    placeholder_name_conflict:
      "This ledger already has a pending member with that name. Choose another name.",
    placeholder_name_invalid: "Enter the pending member's name.",
    placeholder_name_member_conflict:
      "This ledger already has a member with that name. Choose another name.",
    placeholder_name_too_long:
      "The pending member's name can be at most 100 characters.",
    placeholder_rename_failed:
      "Could not rename the pending member. Please try again later.",
  },
} as const satisfies LocaleMessages["ledgerPlaceholderMemberErrors"];
