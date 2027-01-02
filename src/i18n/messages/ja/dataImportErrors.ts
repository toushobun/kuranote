import type { LocaleMessages } from "../../localeMessagesType";

export const dataImportErrors = {
  dataImportError: {
    executionFailed:
      "データを取り込めませんでした。しばらくしてからもう一度お試しください。",
    executionInvalid:
      "取り込むファイルか進み具合が変わりました。形式を確認し直してから取り込んでください。",
    fileTooLarge: "ファイルサイズは 300MB 以下にしてください。",
    holderMappingConflict:
      "名義人の対応づけが、家計簿の今のメンバーか招待待ちメンバーと食い違っています。確認し直してから取り込んでください。",
    ledgerInvalid:
      "家計簿が存在しないか、停止されているか、アクセスできません。",
    referenceInvalid: "取り込むデータが参照する基本データが正しくありません。",
    validationFailed:
      "ファイルを確認できませんでした。しばらくしてからもう一度お試しください。",
  },
  importStructuralError: {
    fileTypeUnsupported: "Excel ファイルだけに対応しています。",
    fileUnreadable:
      "ファイルを読み取れません。壊れていない有効な Excel ファイルか確認してください。",
    missingRequiredColumns:
      "「{sheetLabel}」シートに必須の列がありません：{columns}。",
    sheetNotFound:
      "「収支」「振替」「残高変更」シートが見つからないため取り込めません。",
    unknownColumns:
      "「{sheetLabel}」シートに認識できない列があります：{columns}。列名が正しいか確認してください。",
    workbookEmpty: "ファイルが空か、認識できるシートがありません。",
  },
  importPhotoValidation: {
    invalidPosition: "画像は「写真1」～「写真5」列のデータ行に置いてください。",
    duplicate: "同じ行の同じ写真列に複数の画像は置けません。",
    unreadable: "画像を読み込めません。差し替えてからもう一度お試しください。",
    notFirstRow: "伝票に紐づく写真は、そのグループの最初の行にだけ置けます。",
    multipleIncomeExpenseSheets:
      "写真を含む場合、「収支」シートは 1 つだけにしてください。そうしないと画像がどの記録のものか区別できません。",
    unsupportedSheet:
      "レシートの写真は「収支」シートの「写真1」～「写真5」列にだけ置けます。",
  },
  importRowError: {
    accountRequired: "口座を入力してください。",
    currencyInvalid:
      "口座の通貨は CNY のようなアルファベット 3 文字にしてください。",
    dateInvalid:
      "日付の形式が正しくありません。YYYY-MM-DD HH:MM:SS にしてください。",
    holderInvalid:
      "口座の名義人は 0 人か 1 人だけ入力できます。複数の名義人には対応していません。",
    noteTooLong: "メモは {importNoteMaxLength} 文字以内にしてください。",
  },
  balanceAdjustmentImportError: {
    amountInvalid:
      "金額は 0 以外で、絶対値が 1 兆未満、小数点以下 2 桁までの数字にしてください。",
    typeInvalid: "取引の種類は「残高変更」にしてください。",
  },
  incomeExpenseImportError: {
    amountInvalid: "金額は小数点以下 2 桁までの 0 以上の数字にしてください。",
    billRefFirstRowPlaceholder:
      "伝票「{billRef}」の {rowNumber} 行目はこの伝票が最初に出てくる行のため、{columns} に「-」は使えません。実際の値を入力してください。",
    billRefSharedMismatch:
      "伝票「{billRef}」の {firstRowNumber} 行目と {rowNumber} 行目で {columns} が一致しないため、1 つの取引にまとめられません。",
    paymentCountMismatch:
      "口座・口座の名義人・口座の種類・支払額の個数はそろえてください（名義人は空欄のままでも構いません）。",
    singlePaymentAmount: "口座が 1 つだけの場合、支払額は空欄にしてください。",
    parentCategoryRequired: "大分類を入力してください。",
    typeInvalid: "取引の種類は「支出」か「収入」にしてください。",
  },
  importIncomeLinkError: {
    featureDisabled:
      "この家計簿では返金・精算の機能がオフです。家計簿の設定でオンにしてから取り込んでください。",
    invalidCategory:
      "「特別収入」は収入の明細だけに使え、小分類は「返金」か「精算」にしてください。ほかのカテゴリではシステムの予約名を使えません。",
    pendingInvalid:
      "「精算待ち」には、支出の明細で「はい」を入力するか空欄にしてください。",
    targetRequired: "返金・精算には「元の支出行」を入力してください。",
    targetInvalid: "「元の支出行」は 1 より大きい整数の行番号にしてください。",
    targetNotExpense:
      "「元の支出行」は同じ収支シートの支出明細を指してください。",
    targetUnexpected: "「元の支出行」を入力できるのは返金・精算だけです。",
    targetNotPending:
      "精算に紐づく元の支出は「精算待ち」を「はい」にしてください。",
    targetSameGroup: "同じ伝票の中の支出には紐づけられません。",
    dependencyCycle:
      "伝票どうしの紐づけが循環しているため、取り込む順番を決められません。",
    multipleSheets:
      "返金・精算の紐づけを含む場合、「収支」シートは 1 つだけにしてください。",
    targetNotImported:
      "元の支出明細を取得できません。取り込みに失敗したか、読み込めなかった可能性があります。",
    systemCategoryMissing:
      "この家計簿には返金または精算のシステムカテゴリがありません。",
    currencyInvalid: "返金・精算と元の支出の通貨は換算に対応していません。",
    rateMissing:
      "返金・精算と元の支出の間で、その日付の為替レートがありません。",
  },
  transferImportError: {
    amountInvalid:
      "金額は 0 より大きく、通貨の桁数に合った数字にしてください。",
    targetAmountRequired: "通貨の違う振替では入金額を入力してください。",
    targetAmountInvalid:
      "入金額は 0 より大きく、通貨の桁数に合った数字にしてください。",
    targetAmountMismatch:
      "同じ通貨の振替では、入金額を金額と同じにしてください。",
    feeAmountInvalid:
      "手数料は 0 より大きく、振替元口座の通貨の桁数に合った数字にしてください。",
    fromAccountCurrencyInvalid:
      "振替元口座の通貨は CNY のようなアルファベット 3 文字にしてください。",
    fromAccountRequired: "振替元口座を入力してください。",
    sameAccount: "振替元と振替先に同じ口座は使えません。",
    toAccountCurrencyInvalid:
      "振替先口座の通貨は CNY のようなアルファベット 3 文字にしてください。",
    toAccountRequired: "振替先口座を入力してください。",
    typeInvalid: "取引の種類は「{transferTypeValue}」にしてください。",
  },
  dataImportExecutionError: {
    newPlaceholderMemberConflict:
      "{namesPresent, select, true {「{names}」は家計簿のメンバーと同じ名前のため、招待待ちメンバーとして作成できません。名義人の対応づけでそのメンバーを選んでください。} other {作成しようとした招待待ちメンバーが家計簿のメンバーと同じ名前です。名義人の対応づけでそのメンバーを選んでください。}}",
    accountAmbiguous:
      "家計簿に、名前・名義人・通貨・口座の種類がすべて同じ口座「{name}」が複数あり、どれを使うか決められません。",
    childCategoryRequired:
      "大分類「{parentName}」に小分類が入力されていません。この記録には小分類が必要です。",
    holderAmbiguous:
      "家計簿に表示名「{name}」のメンバーが複数いるため、口座の名義人を決められません。",
    holderMappingInvalid:
      "名義人の対応づけに、この家計簿に属さないメンバーか招待待ちメンバーが含まれています（参加済みか削除済みの可能性があります）。形式を確認し直してから取り込んでください。",
    holderMissingWarning:
      "家計簿に表示名「{name}」の有効なメンバーが見つからないため、名義人なしとしてこの記録を取り込みました。",
    merchantAmbiguous:
      "家計簿に「{name}」に当てはまるお店が複数あり、どれを使うか決められません。",
    newPlaceholderNameConflict:
      "家計簿に同じ名前の招待待ちメンバーがいます。名義人の対応づけでその招待待ちメンバーを選んでください。",
    rowFailed:
      "この記録を取り込めませんでした。しばらくしてからもう一度お試しください。",
    photoUploadFailed:
      "この記録のレシート写真をアップロードできなかったため、記録は作成していません。",
  },
  suishoujiFileError: {
    fileUnreadable:
      "ファイルを読み取れません。壊れていない有効な Excel ファイルか確認してください。",
    missingColumns:
      "「{sheet}」シートに「{columns}」列がありません。随手記から書き出した元のファイルを使ってください。",
    renamedCategory: "{name}（随手記）",
    notSuishoujiFile:
      "随手記が書き出す「支出」「収入」「振替」「残高変更」シートが見つかりません。随手記から書き出したファイルか確認してください。",
  },
  importJob: {
    alreadyRunning:
      "この家計簿では取り込みが進行中です。完了してから取り込んでください。",
    loadFailed:
      "取り込みの進み具合を読み込めませんでした。しばらくしてからもう一度お試しください。",
    notFound: "この取り込みが見つかりません。削除された可能性があります。",
    retryFailed:
      "再試行を開始できませんでした。しばらくしてからもう一度お試しください。",
    failedRowsFailed:
      "失敗した行を読み込めませんでした。しばらくしてからもう一度お試しください。",
    startFailed:
      "取り込みを開始できませんでした。しばらくしてからもう一度お試しください。",
    stopFailed:
      "取り込みを停止できませんでした。しばらくしてからもう一度お試しください。",
    listFailed:
      "取り込み履歴を読み込めませんでした。しばらくしてからもう一度お試しください。",
    undoFailed:
      "取り消しを完了できませんでした。しばらくしてからもう一度お試しください。削除済みの記録は戻りません。もう一度取り消すと続きから削除します。",
    undoNotFinished:
      "取り込みがまだ終わっていません。終わってから取り消せます。",
    undoExpired:
      "取り込みの完了から 30 分以上たったため、取り消せません。問題のある記録は直接修正してください。",
    undoAccountArchived:
      "この取り込みの記録が削除済みの口座を使っています。口座を元に戻してから取り消してください。",
    uploadFailed:
      "取り込み内容をアップロードできませんでした。接続を確認して「取り込みを開始」をもう一度押してください。",
  },
} as const satisfies LocaleMessages["dataImportErrors"];
