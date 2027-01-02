import type { LocaleMessages } from "../../localeMessagesType";

export const currentLedgerErrors = {
  currentLedgerAccessErrorMessage:
    "家計簿が存在しないか、アクセスする権限がありません。",
  currentLedgerError: {
    ledgerInvalid:
      "この家計簿に切り替えられません。まだメンバーかどうか確認してください。",
    updateFailed:
      "家計簿を切り替えられませんでした。しばらくしてからもう一度お試しください。",
  },
  currentLedgerLoadError: {
    ledgerLoadFailed:
      "家計簿の情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
    memberCountLoadFailed:
      "家計簿のメンバー数を読み込めませんでした。しばらくしてからもう一度お試しください。",
    memberLoadFailed:
      "家計簿のメンバー情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  currentLedgerWriteError: {
    updateFailed:
      "家計簿を切り替えられませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["currentLedgerErrors"];
