import type { LocaleMessages } from "../../localeMessagesType";

export const transactionMessages = {
  transactionFormValidation: {
    accountRequired: "口座を選んでください。",
    amountInvalid: "正しい金額を入力してください。",
    categoryRequired: "小分類を 1 つ選んでください。",
  },
  transactionAmount: {
    netAmount: "正味",
    originalAmount: "元の金額",
  },
  transactionCategorySummary: {
    more: "ほか",
  },
  transactionSharedPayment: {
    groupSummary: "複数口座の記録 {count} 件 · 全体 {recordTotal}",
    multipleAccounts: "{firstAccountName} ほか {accountCount} 口座",
    recordTotal: "複数口座 · 全体 {recordTotal}",
  },
  transactionEditRestriction: {
    archivedAccount:
      "この取引で使っている口座は削除されています。口座を元に戻してから編集してください。",
    linked: "この取引は精算または返金に紐づいているため編集できません。",
    pageTitle: "記録の詳細",
    permission: "この記録はほかのメンバーが作成したため、閲覧のみできます。",
    title: "この取引は編集できません",
  },
  transactionListPageError: {
    initialLoadFailed:
      "明細を読み込めませんでした。しばらくしてから読み込み直してください。",
  },
  transactionSearchPageError: {
    initialLoadFailed:
      "検索結果を読み込めませんでした。しばらくしてから読み込み直してください。",
  },
  transactionPaymentFields: {
    reconciliation:
      "{balanced, select, true {✓ } other {}}{income, select, true {入金} other {支払い}}合計 {paymentTotal} {balanced, select, true {=} other {/}} 明細合計 {itemTotal}",
    addPayment:
      "{income, select, true {入金口座を追加} other {支払い口座を追加}}",
    categoryTypeRestricted:
      "複数の口座を使う場合、収入と支出は混ぜられません。",
    difference: "差額 {difference}",
    removePayment:
      "{income, select, true {入金} other {支払い}}口座 {index} を削除",
  },
  transactionLinkPicker: {
    loading: "紐づけ候補を読み込み中…",
    refundLoadFailed:
      "支出の明細を読み込めませんでした。しばらくしてからもう一度お試しください。",
    reimbursementLoadFailed:
      "精算候補の支出を読み込めませんでした。しばらくしてからもう一度お試しください。",
    retry: "再試行",
  },
} as const satisfies LocaleMessages["transactionMessages"];
