import type { LocaleMessages } from "../../localeMessagesType";

export const fallbackNames = {
  defaultLedgerName: "家計簿",
  inviteCreated: "作成済み",
  signedInUser: "ログインユーザー",
  unassignedAccountHolder: "名義人未指定",
  unknownPlaceholderHolder: "招待待ちメンバー",
  unnamedUser: "名前未設定のユーザー",
  unspecifiedMerchant: "お店未指定",
} as const satisfies LocaleMessages["fallbackNames"];
