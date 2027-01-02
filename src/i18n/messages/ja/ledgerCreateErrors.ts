import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerCreateErrors = {
  ledgerCreateError: {
    authRequired:
      "ログインの有効期限が切れました。もう一度ログインしてください。",
    createFailed:
      "家計簿を作成できませんでした。内容を確認して、しばらくしてからもう一度お試しください。",
    currencyInvalid: "基本通貨の指定が正しくありません。",
    displayColorInvalid: "カラーの指定が正しくありません。",
    displayNameRequired: "自分の表示名を入力してください。",
    displayNameTooLong: "自分の表示名は 100 文字以内で入力してください。",
    nameRequired: "家計簿の名前を入力してください。",
    nameTooLong: "家計簿の名前は 100 文字以内で入力してください。",
    userInactive: "このアカウントは使用できません。管理者に連絡してください。",
  },
  ledgerCreateLoadError: {
    userProfileLoadFailed:
      "ユーザー情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  ledgerCreateWriteError: {
    createFailed:
      "家計簿を作成できませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["ledgerCreateErrors"];
