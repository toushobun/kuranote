import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerUi = {
  Ledgers: {
    switchFailed: "Could not switch ledgers",
    listTitle: "My ledgers",
    switchedTo: 'Switched to "{name}".',
    switched: "Current ledger switched.",
    switchSucceeded: "Switched",
    currentLedger: "Current ledger",
    inUse: "In use",
    members: "Members",
    memberCount: "{memberCount}",
    baseCurrency: "Default currency",
    myRole: "My role",
    openSettings: "Open {name} settings",
    listMeta: "{memberCount} members · {baseCurrency} ·",
    switchTo: "Switch to {ledgerName}",
    switchButton: "Switch",
    admin: "Admin",
    member: "Member",
    owner: "Owner",
    viewer: "Viewer",
  },
  LedgerInvite: {
    invitedBy: "{inviterName} invited you to keep a ledger together.",
    defaultInviter: "The ledger admin",
    joinedAlt: "Already joined illustration",
    roleAdmin:
      "Once you join, you can manage the ledger, members, and settings, and record together.",
    roleMember:
      "Once you join, you can view and record this ledger's data together.",
    roleViewer:
      "Once you join, you can view this ledger's data but can't add or change records.",
    expiredAlt: "Expired invite illustration",
    inviteAlt: "Ledger invite illustration",
    networkErrorMessage:
      "Could not join the ledger. Check your connection and try again.",
    back: "Back",
    expiredTitle: "Invite expired",
    joinedTitle: "You've already joined this ledger",
    inviteTitle: "You're invited to a ledger",
    expiredDescription:
      "This invite link is no longer valid. Ask the admin to send a new invite.",
    joinedDescription:
      "This account is already a member of this ledger. You don't need to join again.",
    backToHome: "Back to home",
    openLedger: "Open ledger",
    cancel: "Cancel",
    join: "Join ledger",
    joinFailed: "Could not join ledger",
  },
  LedgerInviteEntry: {
    currentLedger: "Current ledger",
    close: "Close",
    copyLink: "Copy link",
    detailTitle: "Invite details",
    closeDetail: "Close invite details",
    createdAt: "Created",
    status: "Status",
    pending: "Pending",
    linkUnavailable:
      "The invite link is unavailable. Refresh the page and try again.",
    adminOnly: "Only admins or the owner can see invite links and QR codes.",
    qrUnavailable:
      "The invite link is unavailable, so the QR code cannot be shown",
    revoke: "Revoke invite",
    copied: "Copied",
    created: "Invite link created",
    expired: "This invite link is no longer valid.",
    revoked: "Invite revoked",
    copyFailed: "Copy failed. Please copy the invite link manually",
  },
  LedgerSettings: {
    saved: "Saved",
    memberSettings: "Member settings",
    close: "Close",
    memberHint:
      "Regular members can only change their own nickname and color in this ledger.",
    displayName: "Nickname in this ledger",
    color: "Color in this ledger",
    role: "Member role",
    cancel: "Cancel",
    save: "Save changes",
  },
  LedgerInviteQrCode: {
    qrAria: "Ledger invite QR code, {ledgerName}",
    qrTitle: "Invite QR code for {ledgerName}",
    scanHint: "Scan with your camera to join",
  },
  LedgerSpecialStatusSetting: {
    sectionTitle: "Item special status",
    switchLabel: "Use special status",
  },
  LedgerSpecialStatusBadges: {
    pendingRefund: "Awaiting refund",
    refunded: "Refunded",
  },
  LedgerInviteRoleRow: {
    title: "Role",
    selectRole: "Choose invite role, currently {label}",
  },
  LedgerInviteLinkField: {
    label: "Invite link",
    copy: "Copy",
  },
} as const satisfies LocaleMessages["ledgerUi"];
