import type { LocaleMessages } from "../../localeMessagesType";

export const transactionUi = {
  TransactionSearch: {
    loading: "検索結果を読み込み中",
    searching: "検索中...",
    loadFailed: "検索結果を読み込めませんでした",
    retry: "再読み込み",
    cancel: "キャンセル",
    clearLabel: "検索語を消去",
    guideTitle: "お店・メモ・金額・メンバーで検索できます",
    inputLabel: "検索キーワード",
    placeholder: "お店、メモ、金額、メンバー",
    resultCount: "{count} 件の結果",
    searchingLabel: "検索中",
  },
  TransactionMonthList: {
    itemsLoadFailed: "このグループの記録を読み込めませんでした。",
    groupsLoadFailed: "ほかのグループを読み込めませんでした。",
    empty: "まだ記録がありません。",
    transactionCount: "{transactionCount} 件",
    balance: "収支",
    income: "収入",
    expense: "支出",
    groupEmpty: "このグループにはまだ記録がありません。",
    retry: "再試行",
  },
  TransactionAmountKeypad: {
    clear: "クリア",
    plus: "足す",
    minus: "引く",
    backspace: "1 文字消す",
    confirm: "決定",
    keypad: "金額の計算機",
    display: "計算機の表示金額",
  },
  TransactionGroupList: {
    incomeExpenseTotal:
      "収入 {currencySymbol}{income} / 支出 {currencySymbol}{expense} / 合計 {total}",
    expense: "支出 {currencySymbol}{amount}",
    income: "収入 {currencySymbol}{amount}",
    total: "合計 {amount}",
  },
  TimePickerColumns: {
    hour: "{option} 時を選ぶ",
    minute: "{option} 分を選ぶ",
    second: "{option} 秒を選ぶ",
  },
  TransactionFormPage: {
    title: "記録を追加",
    forbiddenTitle: "記録を追加できません",
    forbiddenDescription:
      "この家計簿でのあなたの役割には、記録を追加する権限がありません。",
    backToTransactions: "明細に戻る",
  },
  EditTransactionShell: {
    deleteLinkedDescription:
      "紐づいた返金・精算も解除されます。削除すると元に戻せません。",
    deleteDescription: "削除すると元に戻せません。",
    deleteTitle: "記録を削除しますか？",
    saveFailed: "保存できませんでした",
  },
  Transactions: {
    retry: "再読み込み",
    loadFailed: "明細を読み込めませんでした",
  },
  TransactionStepFlowSkeleton: {
    loading: "データを読み込み中",
  },
  TransactionPageTopBar: {
    close: "閉じる",
  },
  EditTransactionSkeleton: {
    loading: "データを読み込み中",
  },
  TransactionPendingReimbursementCheckbox: {
    label: "精算待ち",
  },
  TransactionRow: {
    accountTransfer: "口座間の移動",
  },
  transactionFilterUtils: {
    account: "口座別",
    category: "小分類別",
    day: "日別",
    holder: "名義人別",
    member: "{memberFilterLabel}別",
    merchant: "お店別",
    month: "月別",
    parentCategory: "大分類別",
    quarter: "四半期別",
    week: "週別",
    year: "年別",
    specialStatus: "特別な状態別",
  },
  transactionFilterDates: {
    rangeStart: "開始",
    rangeEnd: "終了",
  },
} as const satisfies LocaleMessages["transactionUi"];
