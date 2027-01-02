import type { LocaleMessages } from "../../localeMessagesType";

export const accountUi = {
  AccountSummaryCard: {
    totalBalance: "口座の合計残高",
    showBalance: "残高を表示",
    hideBalance: "残高を隠す",
    accountCountLabel: "口座数",
    accountCount: "{count} 件",
    holderLabel: "名義人",
    holderCount: "{holderCount} 人",
  },
  Accounts: {
    emptyFilteredDescription: "別の口座の種類に切り替えてください。",
    emptyDescription: "この家計簿には表示できる口座がまだありません。",
    emptyFilteredTitle: "この種類の口座はまだありません",
    deletedDescription: "口座を削除しました。過去の記録は削除されません。",
    deletedTitle: "削除しました",
    createdTitle: "追加しました",
    savedTitle: "保存しました",
  },
  ArchiveAccountButton: {
    confirmDescription:
      "削除すると口座一覧に表示されなくなります。過去の記録は削除されません。",
    button: "口座を削除",
    confirmTitle: "口座を削除しますか？",
  },
  AccountList: {
    emptyDescription: "まず口座を追加してください。",
    emptyTitle: "口座がまだありません",
  },
  AccountCard: {
    noHolder: "名義人未設定",
    inUse: "使用中",
    disabled: "停止中",
  },
} as const satisfies LocaleMessages["accountUi"];
