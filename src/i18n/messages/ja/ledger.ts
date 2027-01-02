import type { LocaleMessages } from "../../localeMessagesType";

export const ledger = {
  page: {
    title: "家計簿の管理",
    backToSettings: "設定に戻る",
    create: "家計簿を追加",
    loading: "家計簿データを読み込み中",
  },
  basicInfoField: {
    clearLedgerName: "家計簿の名前を消去",
    colorLabel: "自分のカラー",
    currencyLabel: "基本通貨",
    displayNameLabel: "自分の表示名",
    ledgerNameLabel: "家計簿の名前",
  },
  featureSetting: {
    loadFailed:
      "機能の設定を読み込めませんでした。しばらくしてからもう一度お試しください。",
    loading: "機能の設定を読み込み中…",
    multiAccountPayment: {
      sectionTitle: "複数口座での支払い",
      switchLabel: "複数口座での支払いを使う",
    },
    retry: "再試行",
  },
  settingsPage: {
    saved: "家計簿の設定を保存しました。",
    saveFailed: "家計簿の設定を保存できませんでした",
    title: "家計簿の設定",
    backToLedgers: "家計簿の管理に戻る",
    loading: "家計簿の設定を読み込み中",
    current: "使用中",
    summary: "メンバー {memberCount} 人 · {currency}",
    basicInfo: "基本情報",
    ledgerName: "家計簿の名前",
    baseCurrency: "基本通貨",
    features: "記録の機能",
    specialStatus: "明細の特別な状態",
    multiAccountPayment: "複数口座での支払い",
    members: "メンバー",
    cancel: "キャンセル",
    save: "保存",
    enable: "オンにする",
    disable: "オフにする",
    featureConfirm: {
      transactionItemSpecialStatusEnabled: {
        enable: {
          title: "明細の特別な状態をオンにしますか？",
        },
        disable: {
          title: "明細の特別な状態をオフにしますか？",
        },
      },
      multiAccountPaymentEnabled: {
        enable: {
          title: "複数口座での支払いをオンにしますか？",
        },
        disable: {
          title: "複数口座での支払いをオフにしますか？",
        },
      },
    },
  },
} as const satisfies LocaleMessages["ledger"];
