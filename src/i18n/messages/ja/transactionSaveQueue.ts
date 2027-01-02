import type { LocaleMessages } from "../../localeMessagesType";

export const transactionSaveQueue = {
  networkFailed: "ネットワークに接続できません。あとで自動的に再試行します。",
  savingTitle: "保存中…",
  savingDescription: "サーバーにアップロードしています。操作を続けられます。",
  saveFailedTitle: "保存できませんでした",
  uploadingMark: "アップロード中",
  failedMark: "未アップロード",
  bannerTitle: "{count} 件の記録がまだアップロードされていません",
  bannerDescription: "タップして原因を確認・対応",
  pageTitle: "アップロード待ち",
  pageEmpty: "すべての記録をアップロードしました。",
  backToSettings: "マイページに戻る",
  back: "戻る",
  needsActionSection: "対応が必要",
  waitingSection: "アップロード待ち",
  operationLabels: {
    create: "追加",
    saveEdit: "変更",
    updateBalanceAdjustment: "変更",
    void: "削除",
  },
  statusRejected: "アップロード失敗",
  statusUploading: "アップロード中",
  statusWaitingNetwork: "ネットワーク待ち",
  statusRetrying: "あとで再試行",
  offlineDescription:
    "ネットワークに接続されていません。接続されると自動でアップロードします。",
  retryingDescription:
    "アップロードできませんでした。あとで自動的に再試行します。",
  uploadingDescription: "サーバーにアップロードしています。",
  noPreview: "この記録の内容はアップロード後に表示されます。",
  retryNow: "今すぐ再試行",
  discard: "この記録を破棄",
  openRecord: "記録を開く",
  editAndResave: "修正して保存し直す",
  discardDialogTitle: "この記録を破棄しますか？",
  discardDialogDescription:
    "この変更はまだサーバーに保存されていません。破棄するとスマホから削除され、元に戻せません。",
  settingsMenuLabel: "アップロード待ち",
  settingsMenuTrailing: "{count} 件",
  logoutDialogTitle: "アップロードされていない記録があります",
  logoutWarning:
    "{count} 件の記録がまだアップロードされていません。ログアウトするとスマホから削除されます。",
} as const satisfies LocaleMessages["transactionSaveQueue"];
