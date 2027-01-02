import type { LocaleMessages } from "../../localeMessagesType";

export const merchantErrors = {
  merchantError: {
    merchantPresetInvalid:
      "プリセットのお店が更新されたか、家計簿の通貨と合いません。開き直してから選んでください。",
    merchantPresetLoadFailed:
      "プリセットのお店を読み込めませんでした。しばらくしてからもう一度お試しください。",
    merchantPresetAddFailed:
      "プリセットのお店を追加できませんでした。しばらくしてからもう一度お試しください。",
    aliasDuplicate:
      "このお店の別名はすでにあります。変更してからもう一度お試しください。",
    aliasInvalid: "お店の別名の指定が正しくありません。",
    aliasTooLong: "お店の別名は 100 文字以内にしてください。",
    archiveFailed:
      "お店を削除できませんでした。しばらくしてからもう一度お試しください。",
    createFailed:
      "お店を追加できませんでした。名前が重複していないか確認するか、しばらくしてからもう一度お試しください。",
    ledgerInvalid:
      "家計簿が存在しないか、停止されているか、アクセスできません。",
    merchantAliasListFailed:
      "お店の別名一覧を読み込めませんでした。しばらくしてからもう一度お試しください。",
    merchantAliasReadFailed:
      "お店の別名を読み込めませんでした。しばらくしてからもう一度お試しください。",
    merchantInvalid: "お店の指定が正しくありません。",
    merchantListFailed:
      "お店の一覧を読み込めませんでした。しばらくしてからもう一度お試しください。",
    merchantMergeFailed:
      "お店を統合できませんでした。どちらかのお店が削除または統合された可能性があります。再読み込みしてもう一度お試しください。",
    merchantMergeInvalid: "統合する別のお店を選んでください。",
    merchantMergeNameInvalid:
      "統合後の名前は 2 つのお店の名前から選んでください。",
    merchantMergeNoteTooLong:
      "2 つのお店のメモを合わせると {merchantNoteMaxLength} 文字を超えます。メモを短くしてから統合してください。",
    merchantMergeOptionsLoadFailed:
      "お店の一覧を読み込めませんでした。しばらくしてからもう一度お試しください。",
    merchantReadFailed:
      "お店の情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
    merchantTagArchiveFailed:
      "分類を削除できませんでした。しばらくしてからもう一度お試しください。",
    merchantTagCreateFailed:
      "分類を追加できませんでした。名前が重複していないか確認するか、しばらくしてからもう一度お試しください。",
    merchantTagIconInvalid: "分類のアイコンを選んでください。",
    merchantTagInvalid: "このお店の分類は存在しないか、使えなくなっています。",
    merchantTagListFailed:
      "お店の分類を読み込めませんでした。しばらくしてからもう一度お試しください。",
    merchantTagNameRequired: "分類名を入力してください。",
    merchantTagNameTooLong: "分類名は 100 文字以内にしてください。",
    merchantOrderInvalid: "お店の並び順が正しくありません。",
    merchantTagOrderInvalid: "分類の並び順が正しくありません。",
    merchantReorderFailed:
      "お店の並び順を保存できませんでした。しばらくしてからもう一度お試しください。",
    merchantTagReorderFailed:
      "分類の並び順を保存できませんでした。しばらくしてからもう一度お試しください。",
    merchantSetInvalid:
      "お店の一覧が変更されました。ページを再読み込みしてもう一度お試しください。",
    merchantTagSetInvalid:
      "分類の一覧が変更されました。ページを再読み込みしてもう一度お試しください。",
    merchantTagUpdateFailed:
      "分類を更新できませんでした。名前が重複していないか確認するか、しばらくしてからもう一度お試しください。",
    nameDuplicate: "家計簿に同じ名前のお店があります。別の名前にしてください。",
    nameRequired: "お店の名前を入力してください。",
    nameTooLong: "お店の名前は 100 文字以内にしてください。",
    noteTooLong: "メモは {merchantNoteMaxLength} 文字以内にしてください。",
    permissionDenied: "お店を管理できるのは家計簿のオーナーか管理者だけです。",
    updateFailed:
      "お店を更新できませんでした。名前が重複していないか確認するか、しばらくしてからもう一度お試しください。",
  },
  merchantLoadError: {
    listLoadFailed:
      "お店の一覧を読み込めませんでした。しばらくしてからもう一度お試しください。",
    loadFailed:
      "お店を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  merchantWriteError: {
    createFailed:
      "お店を追加できませんでした。しばらくしてからもう一度お試しください。",
    updateFailed:
      "お店を更新できませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["merchantErrors"];
