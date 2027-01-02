import type { LocaleMessages } from "../../localeMessagesType";

export const dataImportExport = {
  page: {
    title: "データの取り込み・書き出し",
    backToSettings: "設定に戻る",
  },
  entry: {
    import: {
      title: "データを取り込む",
    },
    suishouji: {
      title: "随手記から取り込む",
    },
    export: {
      title: "データを書き出す",
    },
    history: {
      title: "取り込み履歴",
    },
  },
  dataTransferBack: {
    backToEntry: "データの取り込み・書き出しに戻る",
    backToHistory: "取り込み履歴に戻る",
  },
  dataImportPage: {
    title: "データを取り込む",
    loading: "取り込みページを読み込み中",
  },
  dataImportFileField: {
    description: "300MB 以内の Excel ファイルに対応",
    chooseFileButton: "ファイルを選ぶ",
    reselectButton: "選び直す",
    checking: "確認中…",
    noFileSelected: "ファイルが選ばれていません",
  },
  dataImportResult: {
    balanceAdjustmentCountLabel: "残高変更 {count} 件",
    incomeExpenseCountLabel: "収支 {count} 件",
    transferCountLabel: "振替 {count} 件",
    photoCountLabel: "写真 {count} 枚",
    failureTitle: "{count} か所の修正が必要です",
    moreIssues: "ほか {count} か所",
    structuralTitle: "ファイルの構成",
    successTitle: "取り込めます",
    emptySummary: "取り込む記録がありません",
    rowIssue: "{rows} 行目：{reason}",
  },
  dataImportExecution: {
    startButton: "取り込みを開始",
    importingButton: "取り込みを準備中…",
    photoPrepareProgress:
      "写真を圧縮しています {done}/{total}。しばらくお待ちください",
    uploadingHint:
      "アップロード中です。完了したらこのページを離れても大丈夫です",
    successTitle: "{count} 件を取り込みました",
    partialTitle: "{success} 件を取り込み、{failed} 件は取り込めませんでした",
    failureTitle: "記録を取り込めませんでした",
    holderMissingCount: "名義人が見つからない記録 {count} 件",
    createdPlaceholderCount: "招待待ちメンバーを {count} 人作成しました",
  },
  importJobHistory: {
    title: "取り込み履歴",
    loading: "取り込み履歴を読み込み中",
    empty: "直近 30 日の取り込みはありません",
    rowMeta: "{source} · {time}",
    today: "今日",
    yesterday: "昨日",
    chip: {
      completed: "すべて成功 · {success} 件",
      failed: "取り込みなし",
      partial: "一部失敗 · {failed} 件",
      preparing: "準備中",
      running: "取り込み中 {done}/{total}",
      stopped: "停止 · {done}/{total}",
      undone: "取り消し済み",
    },
  },
  dataImportHolderMapping: {
    title: "{count} 人の名義人について、対応するメンバーを確認してください",
    cardTitle: "「{name}」",
    recordCount: "{count} 件の記録",
    ambiguousHint:
      "家計簿に同じ名前のメンバーが複数います。対応する人を選んでください",
    selectLabel: "対応先",
    noHolderOption: "名義人なし",
    memberGroupLabel: "メンバー",
    newPlaceholderOption: "招待待ちメンバー「{name}」を作成",
    cancelButton: "取り込みをやめる",
    confirmButton: "取り込みを続ける",
  },
  dataExportPage: {
    title: "データを書き出す",
    scopeTitle: "書き出す範囲",
    dateRange: "期間",
    dateSummary: "{start} – {end}",
    allDates: "すべての期間",
    unboundedDate: "指定なし",
    startDate: "開始日",
    endDate: "終了日",
    invalidDateRange: "終了日は開始日より前にできません",
    fallbackLedgerName: "家計簿",
    recordTypesTitle: "記録の種類",
    recordTypes: {
      normal: "収支",
      transfer: "振替",
      balance_adjustment: "残高変更",
    },
    button: "Excel で書き出す",
    includePhotos: "写真も書き出す",
    photoSizeHint:
      "写真を含むファイルは大きくなり、書き出しに時間がかかります。",
    photoProgress: "写真を準備中 {done}/{total}",
    success: "{fileName} のダウンロードを開始しました",
    failureTitle: "書き出せませんでした",
    loading: "書き出しページを読み込み中",
  },
  dataImportFormatDescription: {
    title: "ファイル形式の条件を見る",
    fileTypeHint:
      "シート名は「収支」「振替」「残高変更」のいずれかにしてください。",
    unknownColumnHint:
      "列名は下の一覧と完全に同じにしてください。余分な列があるとエラーになります。",
    holderColumnHint:
      "各口座には名義人を 0 人（空欄）か 1 人だけ入力できます。複数口座の名義人はセミコロンの位置で対応し、セル全体や一部の位置を空欄にできます。",
    merchantColumnHint:
      "「お店」は空欄にでき、空欄の記録は「お店なし」として取り込みます。",
    recorderColumnHint:
      "「記録者」列は読み込まれず、記録者はすべて現在ログイン中のアカウントになります。",
    billRefHint:
      "「伝票」列が同じ複数の行では、最初の行以外の日付・口座・口座の名義人・口座の通貨・口座の種類・支払額・お店・お店の分類・メモに「-」を入力すると最初の行の値を引き継ぎます（その行と同じ内容を書いても構いません）。空でない同じ伝票の収入・支出明細は 1 つの記録にまとめ、伝票が空の行はそれぞれ独立した記録になります。",
    accountTypeColumnHint:
      "「口座の種類」列（振替シートでは「振替元の口座の種類」「振替先の口座の種類」）は必須です。伝票の 2 行目以降は「-」で最初の行を引き継げます。入力できる値：{accountTypes}。取り込み時は口座名・名義人・通貨・口座の種類で既存の口座に照合し（口座名の大文字小文字は区別しません）、見つからなければ入力した種類で口座を新しく作ります。",
    splitPaymentHint:
      "複数口座は、すべてが支出の明細で通貨が同じ場合だけ使えます。口座・口座の名義人・口座の種類・支払額は全角か半角のセミコロンで位置を対応させ、個数をそろえてください（前後の空白は取り除きます）。支払額は 0 以上（0 も可）、合計は支出の合計と同じにし、口座は重複できません。口座の通貨は 1 つだけ書きます。例：口座「ギフトカード；クレジットカード」、名義人「；太郎」、種類「その他；クレジットカード」、支払額「2000；1500」で合計 3500。口座が 1 つなら支払額は空欄にし、口座名自体にセミコロンは使えません。",
    balanceAdjustmentHint:
      "「残高変更」の金額は符号付きの差額です。プラスで残高が増え、マイナスで減ります。0 は使えません。収支・振替・残高変更の順に取り込みます。",
    incomeLinkHint:
      "「精算待ち」に「はい」と入力すると精算待ちになります。「元の支出行」には、返金・精算に対応する元の支出明細の、同じ「収支」シート内での行番号（見出し行を含む）を入力します。",
    photoColumnHint:
      "「収支」シートの最後に「写真1」～「写真5」列を追加し、対応するセルに画像を挿入できます。複数行の伝票は最初の行にだけ写真を置けます。",
    transferAmountHint:
      "通貨の違う振替では入金額が必須です。同じ通貨なら空欄か金額と同じにします。手数料は任意で、振替元口座の通貨で入力します。",
    incomeExpenseColumnsTitle: "「収支」シートの列名（* は必須）",
    balanceAdjustmentColumnsTitle: "「残高変更」シートの列名（* は必須）",
    transferColumnsTitle: "「振替」シートの列名（* は必須）",
  },
  importJobPage: {
    pageTitle: "取り込みの進み具合",
    loading: "取り込みの進み具合を読み込み中",
    sourceLabels: {
      excel: "Excel から取り込み",
      suishouji: "随手記から取り込み",
    },
    startedAt: "{source} · {time} 開始",
    statusLabels: {
      completed: "すべて成功",
      failed: "取り込みなし",
      partial: "一部失敗",
      preparing: "準備中",
      running: "取り込み中",
      stopped: "停止",
      undone: "取り消し済み",
    },
    progress: "{done} / {total} 件",
    successCount: "成功 {count}",
    failureCount: "失敗 {count}",
    photoProgress: "写真 {done} / {total} 枚",
    leaveHint: "このページを離れても、取り込みはバックグラウンドで続きます",
    stopButton: "取り込みを停止",
    stopPending: "停止中…",
    stopConfirmTitle: "取り込みを停止しますか？",
    stopConfirmBody:
      "取り込んだ記録は残り、まだ取り込んでいない分は取り込みません。",
    stopConfirmButton: "停止",
    stopSecondTitle: "本当に停止しますか？",
    stopSecondBody:
      "停止すると続きから取り込めません。残りはファイルを取り込み直す必要があります。",
    stopSecondButton: "停止する",
    stopSettlingHint: "停止しています…",
    stoppedTitle: "停止しました。{success} / {total} 件を取り込みました",
    runningCardTitle: "バックグラウンドで取り込み中",
    retryableTag: "そのまま再試行できます",
    retryableHint: "{count} 回自動で再試行しました",
    needsFixTag: "先に修正が必要です",
    needsFixHint: "アプリで補うか、ファイルを修正してください",
    retryButton: "失敗した {count} 件を再試行",
    retryPending: "再試行中…",
    downloadFailedButton: "失敗した行をダウンロード",
    downloadFailedPending: "準備中…",
    failedRowsHint:
      "ダウンロードしたファイルには失敗の理由が入っています。直してそのまま取り込めます",
    failedRowsFileName: "{baseName}_失敗した行.xlsx",
    downloadFailed:
      "失敗した行をダウンロードできませんでした。しばらくしてからもう一度お試しください。",
    detailTitle: "取り込みの詳細",
    undoButton: "この取り込みを取り消す",
    undoLoading: "読み込み中…",
    undoConfirmTitle: "この取り込みを取り消しますか？",
    undoConfirmBody:
      "{photoCountPresent, select, false {この取り込みの記録 {recordCount} 件を削除し、口座残高は元に戻ります。} other {この取り込みの記録 {recordCount} 件と写真 {photoCount} 枚を削除し、口座残高は元に戻ります。}}{editedCountPresent, select, false {} other {うち {editedCount} 件は取り込み後に変更されていますが、一緒に削除します。}}{linkedCountPresent, select, false {} other {これらの支出に紐づいた返金・精算 {linkedCount} 件も一緒に削除します。}}取り込み時に作成した口座・お店・カテゴリは残ります。この操作は取り消せません。",
    undoConfirmButton: "取り消す",
    undoSecondTitle: "本当に取り消しますか？",
    undoSecondBody: "記録 {count} 件が削除され、元に戻せません。",
    undoSecondButton: "取り消す",
    undoWindowHint: "取り込み完了から {minutes} 分以内なら取り消せます",
    undoPending: "取り消し中…",
    undoneTitle: "この取り込みを取り消しました",
    undoneHint: "口座残高を元に戻しました。",
  },
  dataImportAccountType: {
    required: "{column}を入力してください。入力できる値：{accountTypes}。",
    invalid:
      "{column}「{value}」を認識できません。入力できる値：{accountTypes}。",
  },
  suishoujiImport: {
    title: "随手記から取り込む",
    loading: "随手記の取り込みページを読み込み中",
    fileDescription:
      "随手記アプリで Excel ファイルを書き出し（画像付きも可）、選ぶと自動で確認します。",
    sheetCounts: {
      expense: "支出 {count} 件",
      income: "収入 {count} 件",
    },
    transferPhotosHint: "振替の写真 {count} 枚は取り込みません",
    renamedCategoriesHint:
      "カテゴリ「{names}」はシステムカテゴリと同じ名前のため、「（随手記）」を付けて取り込みます",
    merchant: {
      title: "お店",
      columnCount: "お店の列に入力あり",
      noteCount: "メモからお店を判別",
      noneCount: "お店なし",
      adjust: "調整",
      count: "{count} 件",
      candidateHint:
        "うち {count} 件はメモにお店が含まれているかもしれません。「調整」で確認してください",
      noMerchantTitle: "お店がない {count} 件",
      importAsNone: "「お店なし」として取り込む",
      fixInFile: "今は取り込まず、ファイルにお店を入力する",
      fixHint:
        "随手記から書き出したファイルで、次の行の「お店」列にお店を入力してから、上の「選び直す」を押してください。",
      rowLabel: "{sheet} {rowNumber} 行目",
      emptyNote: "（メモなし）",
      showAll: "{count} 件をすべて表示",
      similarTitle: "表記が似ているお店",
      similarCount: "{count} 組",
      similarStatus:
        "{mergedPresent, select, false {1 つのお店にまとめて取り込めます} other {{restPresent, select, false {{merged} 組をまとめました} other {{merged} 組をまとめました。残り {rest} 組はまとめていません}}}}",
    },
    similarMerchantDrawer: {
      title: "表記が似ているお店",
      close: "閉じる",
      mergeLabel: "1 つのお店にまとめる",
      mergeAriaLabel: "{names} をまとめる",
      nameTitle: "まとめた後の名前",
      count: "{count} 件",
      existing: "家計簿にあります",
      confirm: "決定",
    },
    noteMerchantDrawer: {
      title: "メモの中のお店",
      close: "閉じる",
      knownTitle: "知っているお店",
      candidateTitle: "お店かもしれないもの（計 {count} 件）",
      selectAll: "すべて選択",
      selectNone: "すべて解除",
      count: "{count} 件",
      example:
        "「{note}」→ {restNotePresent, select, true {メモ「{restNote}」} other {メモは空欄}}",
      checkboxLabel: "「{name}」をお店として扱う",
      editName: "お店の名前を変更：{name}",
      editTitle: "お店の名前を変更",
      nameLabel: "お店の名前",
      nameRequired: "お店の名前を入力してください",
      cancel: "キャンセル",
      confirm: "決定",
    },
    crossCurrencyTransfers: {
      title: "通貨の違う振替 {count} 件",
      rowLabel: "振替 {rowNumber} 行目",
      sourceAmount: "出金 {amount}",
      targetAmount: "入金 {amount}",
      rateMissing:
        "為替レートが見つかりません。ファイルを選び直してもう一度お試しください",
    },
    project: {
      title: "「プロジェクト」が入力された記録が {count} 件あります",
      toNote: "メモに書く",
      discard: "取り込まない",
    },
    photos: {
      title: "写真も一緒に取り込む",
      hint: "ファイルに写真が {count} 枚あり、取り込みに時間がかかります",
    },
    accounts: {
      title: "口座の種類",
      typeLabel: "「{name}」の口座の種類",
    },
    fixFileButton: "お店を入力したらファイルを選び直す",
  },
} as const satisfies LocaleMessages["dataImportExport"];
