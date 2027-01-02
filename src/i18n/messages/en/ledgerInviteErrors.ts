import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerInviteErrors = {
  inviteMemberLinkFailed:
    'Added {displayNamePresent, select, true {"{displayName}"} other {the pending member}}, but the invite link could not be created. Create it again from the list.',
  ledgerInviteError: {
    accept_failed: "Could not join the ledger. Please try again later.",
    auth_required: "Please log in to continue.",
    create_failed: "Could not create the invite link. Please try again later.",
    invite_already_revoked: "This invite was revoked.",
    invite_already_used: "This invite link has already been used.",
    invite_invalid: "This invite link is invalid or expired.",
    invite_member_name_conflict:
      "A pending member with that name already exists. Create their invite link from the list.",
    invite_role_invalid: "Choose a valid invite role.",
    ledger_not_found: "This ledger does not exist or was deleted.",
    ledger_required: "No ledger specified. Refresh the page and try again.",
    load_failed: "Could not load pending invites. Please try again later.",
    permission_denied: "Only the ledger owner or admins can manage invites.",
    placeholder_already_claimed:
      "This pending member has already been claimed.",
    placeholder_claim_account_name_conflict:
      "An account to take over has the same name (and the same type and currency) as one of your accounts. Ask the ledger admin to rename one of them, then accept the invite.",
    placeholder_claim_existing_member:
      "You are already a member of this ledger, so you can't take over a pending member's accounts with this invite.",
    placeholder_invite_pending:
      "This pending member already has an active invite. Revoke it before creating a new one.",
    placeholder_not_found: "The pending member does not exist or was deleted.",
    placeholder_required: "An invite must name one pending member.",
    revoke_failed: "Could not revoke the invite. Please try again later.",
    user_inactive: "This account is deactivated and cannot join ledgers.",
  },
  ledgerInvitePreviewError: {
    loadFailed: "Could not load the invite. Please try again later.",
  },
  ledgerInviteSchemaError: {
    tokenInvalid: "Invalid invite token.",
  },
} as const satisfies LocaleMessages["ledgerInviteErrors"];
