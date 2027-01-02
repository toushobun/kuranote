import type { LocaleMessages } from "../../localeMessagesType";

export const actionSuccess = {
  avatarChanged: "アイコンを変更しました。",
  displayNameSaved: "ニックネームを保存しました。",
  googleUnlinked: "Google の連携を解除しました。",
  otpSent: "確認コードを送信しました。メールをご確認ください。",
  passwordChanged: "パスワードを変更しました。",
  pickerColumnsSaved: "表示数を保存しました。",
  registered: "登録が完了しました。",
  transactionColorSchemeSaved: "収支の配色を保存しました。",
} as const satisfies LocaleMessages["actionSuccess"];
