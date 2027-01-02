import type { LocaleMessages } from "../../localeMessagesType";

export const categoryUi = {
  CategoryList: {
    emptyTitle: "カテゴリがまだありません",
    emptyTypeTitle: "{type}のカテゴリがまだありません",
    editTitle: "カテゴリを編集",
    nameLabel: "カテゴリ名",
    save: "保存",
  },
  CategoryForm: {
    nameLabel: "カテゴリ名",
    namePlaceholder: "例：食費、給与、交通費",
    typeLabel: "カテゴリの種類",
    parentHelper: "空欄なら大分類になります",
    parentLabel: "親カテゴリ",
    noParent: "親カテゴリなし",
  },
  CategoriesActionState: {
    createFailed: "カテゴリを追加できませんでした",
    updateFailed: "カテゴリを更新できませんでした",
    sortFailed: "カテゴリの並び順を保存できませんでした",
  },
  useCategoryList: {
    sortFailedMessage:
      "カテゴリの並び順を保存できませんでした。しばらくしてからもう一度お試しください。",
  },
  CategoryIconField: {
    fieldLabel: "カテゴリのアイコン",
  },
  CategoryDialogActions: {
    cancel: "キャンセル",
  },
} as const satisfies LocaleMessages["categoryUi"];
