import type { LocaleMessages } from "../../localeMessagesType";

export const transactionErrors = {
  transactionPayment: {
    paymentAccountDuplicate: "1 つの記録で同じ口座を重複して選べません。",
    paymentAmountRequired:
      "複数の口座を選んだ場合は、口座ごとの金額をすべて入力してください。",
    paymentCurrencyMismatch: "複数の口座の通貨はそろえてください。",
    paymentMultiAccountDisabled:
      "この家計簿では複数口座での支払いがオフです。家計簿の設定でオンにしてから複数の口座を選んでください。",
    paymentMultiAccountNotAllowed:
      "複数の口座を使う場合、収入と支出は混ぜられません。口座の入出金の向きは明細と同じにしてください。",
    paymentTotalMismatch: "口座の金額の合計は明細の合計と同じにしてください。",
  },
  transactionValidationError: {
    accountInvalid: "口座の指定が正しくありません。",
    amountInvalid: "金額はマイナスにできず、小数点以下 2 桁までです。",
    transferFeeAmountInvalid:
      "手数料の金額が正しくありません。振替元口座の通貨で入力し直してください。",
    categoryInvalid: "カテゴリの指定が正しくありません。",
    dateInvalid: "日時が正しくありません。",
    merchantInvalid: "お店の指定が正しくありません。",
    noteTooLong: "メモは 2000 文字以内にしてください。",
    itemNoteTooLong:
      "明細のメモは {transactionItemNoteMaxLength} 文字以内にしてください。",
    refundLinkInvalid: "返金に紐づく支出明細が正しくありません。",
    reimbursementLinkInvalid: "精算先の明細が正しくありません。",
    specialStatusInvalid:
      "特別な状態が正しくありません。精算待ちは支出明細だけに使え、精算完了の状態は有効な返金・精算の相殺から自動で決まります。",
    typeInvalid: "記録の種類が正しくありません。",
  },
  transactionTargetError: {
    updateInvalid: "編集対象が正しくありません。",
    voidInvalid: "削除対象が正しくありません。",
  },
  transactionAccessError: {
    itemNotFound: "取引の明細が存在しないか、削除されています。",
    operationFailed:
      "取引を操作できませんでした。しばらくしてからもう一度お試しください。",
    permissionDenied: "この取引を操作する権限がありません。",
    recordNotFound: "取引の記録が存在しないか、削除されています。",
  },
  transactionWriteError: {
    accountInvalid:
      "口座の情報が正しくありません。確認してからもう一度お試しください。",
    amountInvalid:
      "金額の形式が正しくありません。確認してからもう一度お試しください。",
    transferFeeAmountInvalid:
      "手数料の金額が正しくありません。振替元口座の通貨で入力し直してください。",
    categoryInvalid:
      "カテゴリの情報が正しくありません。確認してからもう一度お試しください。",
    dateInvalid:
      "取引日時が正しくありません。確認してからもう一度お試しください。",
    incomeLinkCategoryInvalid:
      "精算や返金に紐づけられるのは収入の明細だけです。",
    incomeLinkConflict: "1 つの収入明細を返金元と精算元の両方にはできません。",
    incomeLinksCreateOnly:
      "精算の紐づけは収入の取引を新しく作るときだけ設定できます。",
    inputInvalid:
      "取引の内容が正しくありません。確認してからもう一度お試しください。",
    itemsInvalid:
      "取引の明細が正しくありません。確認してからもう一度お試しください。",
    linkedEditForbidden:
      "精算や返金に紐づいた取引は、今は変更・削除できません。",
    merchantInvalid:
      "お店の情報が正しくありません。確認してからもう一度お試しください。",
    linkExchangeRateMissing:
      "為替レートがないため、通貨の違う元の支出に紐づけられません。",
    refundAllocationInvalid:
      "返金額が正しくありません。返金の明細を選び直してください。",
    refundedItemInvalid: "返金に紐づく支出明細が無効です。選び直してください。",
    refundLinkConstraintInvalid:
      "返金の紐づけの金額か明細が正しくありません。確認してからもう一度お試しください。",
    refundLinkDuplicate:
      "1 つの返金収入に紐づけられる支出明細は 1 つだけです。再読み込みしてもう一度お試しください。",
    reimbursementItemUnavailable:
      "精算待ちの明細はすでに処理されたか、この家計簿のものではありません。再読み込みしてもう一度お試しください。",
    reimbursementLinkExists:
      "この支出にはまだ精算収入が紐づいています。先に紐づけを外してください。",
    typeInvalid:
      "取引の種類が正しくありません。確認してからもう一度お試しください。",
  },
  transactionSpecialStatusError: {
    derivedStatusForbidden:
      "精算完了の状態は有効な返金・精算の相殺から自動で決まります。",
    disabled: "この家計簿では特別な状態の機能がオフです。",
    incomeLinkConflict: "1 つの収入明細を精算と返金の両方にはできません。",
    incomeLinkIncomeOnly: "精算や返金の紐づけは収入の明細にだけ設定できます。",
    incomeLinkSystemCategoryRequired:
      "返金はシステムカテゴリ「返金」、精算はシステムカテゴリ「精算」を使ってください。通常の収入ではシステムカテゴリを使えません。",
    pendingReimbursementExpenseOnly: "精算待ちは支出明細だけに使えます。",
  },
  transactionLoadError: {
    dashboardSummaryLoadFailed:
      "今月の収支の集計を読み込めませんでした。しばらくしてからもう一度お試しください。",
    groupSummariesLoadFailed:
      "取引のグループを読み込めませんでした。しばらくしてからもう一度お試しください。",
    incomeLinksLoadFailed:
      "収入の紐づけ情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
    itemsLoadFailed:
      "取引の明細を読み込めませんでした。しばらくしてからもう一度お試しください。",
    linkedItemLoadFailed:
      "取引の明細を読み込めませんでした。しばらくしてからもう一度お試しください。",
    membersLoadFailed:
      "メンバーを読み込めませんでした。しばらくしてからもう一度お試しください。",
    multiAccountPaymentSettingLoadFailed:
      "複数口座での支払いの設定を読み込めませんでした。しばらくしてからもう一度お試しください。",
    paymentsLoadFailed:
      "支払いの明細を読み込めませんでした。しばらくしてからもう一度お試しください。",
    recordersLoadFailed:
      "記録者の情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
    recordLoadFailed:
      "取引の記録を読み込めませんでした。しばらくしてからもう一度お試しください。",
    recordsLoadFailed:
      "取引の記録を読み込めませんでした。しばらくしてからもう一度お試しください。",
    specialStatusSettingLoadFailed:
      "特別な状態の設定を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  transactionLinkedEditError: {
    targetInvalid: "この元の支出にはもう紐づけられません。選び直してください。",
    deleteForbidden:
      "この取引には紐づいた返金・精算の明細があります。紐づけを外してから削除してください。",
    inputInvalid:
      "紐づけ編集の確認情報が正しくありません。ページを再読み込みしてもう一度お試しください。",
    itemNotEditable:
      "この明細は、制御付きで編集できる返金・精算の紐づけではありません。",
    itemsInvalid:
      "取引の明細が正しくありません。ページを再読み込みしてもう一度お試しください。",
    itemVersionConflict:
      "取引の明細がほかの操作で更新されました。再読み込みしてもう一度お試しください。",
    linkBroken:
      "このカテゴリや収支の種類だと、今の返金・精算の紐づけが壊れます。",
    specialStatusLocked:
      "精算待ちと精算完了の状態は直接変更できません。関係を変えるには、先に紐づけを外してください。",
    unlinkRequired:
      "この変更は今の返金・精算の紐づけを壊します。紐づけを外してから変更してください。",
    versionInvalid:
      "紐づいた明細のバージョン情報がないか古くなっています。ページを再読み込みしてもう一度お試しください。",
  },
  transactionActionError: {
    createFailed:
      "取引を追加できませんでした。しばらくしてからもう一度お試しください。",
    transferUpdateFailed:
      "振替を更新できませんでした。しばらくしてからもう一度お試しください。",
    typeInvalid:
      "取引の種類の指定が正しくありません。ページを再読み込みしてもう一度お試しください。",
    updateFailed:
      "取引を更新できませんでした。しばらくしてからもう一度お試しください。",
    voidFailed:
      "取引を削除できませんでした。しばらくしてからもう一度お試しください。",
  },
  queuedTransactionError: {
    inputInvalid:
      "アップロード内容が不完全です。この記録を破棄して記録し直してください。",
    ledgerChanged:
      "この記録はほかの家計簿のものです。元の家計簿に切り替えてからもう一度お試しください。",
    lookupFailed:
      "アップロード結果を確認できませんでした。しばらくしてからもう一度お試しください。",
  },
  transactionLinkedEditErrorTitles: {
    deleteForbidden: "紐づいた明細は削除できません",
  },
  balanceAdjustmentError: {
    archivedAccount: "この口座は削除されているため、残高調整を取り消せません",
    archivedCreate: "この口座は削除されているため、残高変更を取り込めません。",
    amountInvalid:
      "残高変更の金額は 0 以外で、絶対値が 1 兆未満、小数点以下 2 桁までにしてください。",
    invalid:
      "残高調整の記録が正しくありません。ページを再読み込みしてもう一度お試しください。",
    updateFailed:
      "残高調整を更新できませんでした。しばらくしてからもう一度お試しください。",
  },
  receiptAiError: {
    unavailable: "AI 読み取りは一時的に使えません。",
    failed: "AI 読み取りに失敗しました。",
  },
  merchantEntryError: {
    invalid: "お店から記録する際の条件が正しくありません。",
    loadFailed:
      "お店の記録候補を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["transactionErrors"];
