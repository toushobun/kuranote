import type { LocaleMessages } from "../../localeMessagesType";

export const categoryErrors = {
  categoryError: {
    archiveFailed: "カテゴリを削除できませんでした。",
    categoryInvalid: "カテゴリの指定が正しくありません。",
    createFailed:
      "カテゴリを追加できませんでした。名前が重複していないか確認するか、しばらくしてからもう一度お試しください。",
    iconInvalid: "アイコン一覧からカテゴリのアイコンを選んでください。",
    ledgerInvalid: "家計簿が存在しないか、削除されています。",
    mergeConflict:
      "小分類が変更されました。ページを再読み込みしてもう一度お試しください。",
    mergeFailed:
      "小分類を統合できませんでした。しばらくしてからもう一度お試しください。",
    mergeInvalid:
      "統合できるのは、どちらも支出かどちらも収入の小分類だけです。",
    moveFailed:
      "小分類を移動できませんでした。しばらくしてからもう一度お試しください。",
    nameConflict:
      "移動先の大分類に同じ名前の小分類があります。「ほかの小分類に統合」を使ってください。",
    nameRequired: "カテゴリ名を入力してください。",
    nameTooLong: "カテゴリ名は 100 文字以内で入力してください。",
    orderInvalid: "カテゴリの並び順が正しくありません。",
    parentInvalid: "大分類の指定が正しくありません。",
    permissionDenied:
      "カテゴリを管理できるのは家計簿のオーナーか管理者だけです。",
    reorderConflict:
      "カテゴリ一覧が変更されました。ページを再読み込みしてもう一度お試しください。",
    reorderFailed:
      "カテゴリの並び順を保存できませんでした。しばらくしてからもう一度お試しください。",
    recordCountsLoadFailed:
      "記録の件数を読み込めませんでした。しばらくしてからもう一度お試しください。",
    typeInvalid: "カテゴリの種類が正しくありません。",
    updateFailed:
      "カテゴリを更新できませんでした。名前が重複していないか確認するか、しばらくしてからもう一度お試しください。",
  },
  categoryLoadError: {
    categoriesLoadFailed:
      "カテゴリを読み込めませんでした。しばらくしてからもう一度お試しください。",
    parentLoadFailed:
      "大分類を読み込めませんでした。しばらくしてからもう一度お試しください。",
    siblingsLoadFailed:
      "同じ階層のカテゴリを読み込めませんでした。しばらくしてからもう一度お試しください。",
    summariesLoadFailed:
      "カテゴリの情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  categoryWriteError: {
    archiveFailed:
      "カテゴリを削除できませんでした。しばらくしてからもう一度お試しください。",
    createFailed:
      "カテゴリを作成できませんでした。しばらくしてからもう一度お試しください。",
    updateFailed:
      "カテゴリを更新できませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["categoryErrors"];
