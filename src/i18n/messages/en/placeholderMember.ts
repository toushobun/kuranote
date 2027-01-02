import type { LocaleMessages } from "../../localeMessagesType";

export const placeholderMember = {
  pendingLabel: "Pending",
  statusLinkPending: "Waiting to join",
  statusNoLink: "No link yet",
  nameLabel: "Name",
  namePlaceholder: "e.g. Grandma",
  close: "Close",
  detailDialogTitle: "Pending member",
  renameLabel: "Rename",
  renameSave: "Save name",
  rowAriaLabel: "{name}, {status}",
  readOnlyNote: "Only admins or the owner can manage pending members.",
  notMemberNote:
    "Family members who haven't joined yet can already hold accounts",
  generateInvite: "Create personal invite link",
  viewInvite: "View invite link",
  inviteSectionTitle: "Personal invite",
  draftTitle: 'Invite "{name}"',
  deleteAction: "Delete pending member",
  deleteConfirmTitle: "Delete pending member?",
  deleteConfirmDescription:
    'Delete "{name}"? Their invite link will also stop working, and this cannot be undone. If they still hold accounts, change those holders to someone else or to no holder first.',
  deleteConfirmLabel: "Delete",
  renamedTitle: "Name updated",
  deletedTitle: "Pending member deleted",
  renameFailureTitle: "Could not rename",
  inviteEntryTitle: "Invite members",
  inviteDialogTitle: "Invite members",
  inviteDialogDescription: "Create a link to invite them",
  inviteSubmit: "Create invite link",
  revokeConfirmTitle: "Revoke this invite?",
  revokeConfirmDescription:
    "Once revoked, the invite link stops working immediately and cannot be restored.",
  revokeConfirmLabel: "Revoke",
  inviteFailureTitles: {
    create: "Could not create invite link",
    invite: "Could not invite member",
    revoke: "Could not revoke invite",
  },
  identityNotice:
    'You are invited to join the ledger as "{name}". Once you join, the accounts and records under "{name}" become yours.',
  inviterIdentityNotice:
    'When "{name}" joins, the accounts and records under that name move to their account',
  notGeneratedLabel: "Not created",
  accountHolderGroupLabel: "Pending members",
  accountHolderOptionLabel: "{name} (pending)",
} as const satisfies LocaleMessages["placeholderMember"];
