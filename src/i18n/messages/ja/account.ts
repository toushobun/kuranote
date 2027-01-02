import type { LocaleMessages } from "../../localeMessagesType";

export const account = {
  page: {
    title: "口座管理",
    backToSettings: "設定に戻る",
    allTypes: "すべて",
    create: "口座を追加",
    loading: "口座データを読み込み中",
  },
  form: {
    back: "戻る",
    backToAccounts: "口座管理に戻る",
    createTitle: "口座を追加",
    createErrorTitle: "口座を追加できませんでした",
    loading: "口座の追加ページを読み込み中",
    editTitle: "口座を編集",
    editErrorTitle: "口座を保存できませんでした",
    editLoading: "口座の編集ページを読み込み中",
    archive: "削除",
    basicSection: "基本情報",
    nameLabel: "口座名",
    namePlaceholder: "例：財布の現金",
    typeLabel: "口座の種類",
    amountSection: "金額",
    currencyLabel: "通貨",
    initialBalanceLabel: "初期残高",
    initialBalanceHelper: "クレジットカードの未払い分はマイナスで入力",
    currentBalanceLabel: "現在の残高",
    currentBalanceHelper:
      "変更すると残高調整が自動で記録されます。メモも付けられます",
    holderSection: "名義人",
    noHolderOptions: "この家計簿には選べる名義人がいません。",
    preservedHolderLabel: "{name}（非アクティブ）",
    preservedHolderHelper: "新しい名義人を選ぶと元の名義人と入れ替わります",
    cancel: "キャンセル",
    save: "口座を保存",
    saveChanges: "変更を保存",
  },
  icon: {
    websiteLabel: "URL（任意）",
  },
} as const satisfies LocaleMessages["account"];
