import type { LocaleMessages } from "../../localeMessagesType";

export const fallbackNames = {
  defaultLedgerName: "Family ledger",
  inviteCreated: "Created",
  signedInUser: "Signed-in user",
  unassignedAccountHolder: "No holder",
  unknownPlaceholderHolder: "Pending member",
  unnamedUser: "Unnamed user",
  unspecifiedMerchant: "No merchant",
} as const satisfies LocaleMessages["fallbackNames"];
