import type { LocaleMessages } from "../../localeMessagesType";

export const userErrors = {
  ledgerDisplayNameConflict: {
    detail: "「{ledgerName}」：{reason}",
    message:
      "次の家計簿ではこのニックネームを使えないため、変更していません。{details}。ニックネームを変えるか、これらの家計簿のチェックを外してください。",
  },
  userError: {
    avatarFileTooLarge:
      "アイコン画像は {sizeMb}MB 以下にしてください。別の画像でもう一度お試しください。",
    avatarFileRequired: "アイコン画像を選んでください。",
    avatarFileTypeUnsupported:
      "JPEG、PNG、WebP 形式の画像だけに対応しています。",
    avatarImageUnreadable:
      "この画像を読み込めません。別の画像でもう一度お試しください。",
    avatarUpdateFailed:
      "アイコンを変更できませんでした。しばらくしてからもう一度お試しください。",
    avatarUploadFailed:
      "アイコンをアップロードできませんでした。しばらくしてからもう一度お試しください。",
    avatarUrlHttpsRequired: "アイコンの URL は HTTPS にしてください。",
    avatarUrlInvalid: "アイコンの URL は有効な HTTPS URL にしてください。",
    displayNameLedgerInvalid:
      "家計簿の指定が正しくありません。ページを再読み込みしてもう一度お試しください。",
    displayNameLedgerPermissionDenied:
      "一部の家計簿にニックネームを反映できません。ページを再読み込みしてもう一度お試しください。",
    displayNameRequired: "ニックネームを入力してください。",
    displayNameTooLong: "ニックネームは {displayNameMaxLength} 文字までです。",
    displayNameUpdateFailed:
      "ニックネームを保存できませんでした。しばらくしてからもう一度お試しください。",
    ledgerDisplayNamesLoadFailed:
      "家計簿ごとのニックネームを読み込めませんでした。しばらくしてからもう一度お試しください。",
    profileInvalid:
      "ユーザー情報の形式が正しくありません。しばらくしてからもう一度お試しください。",
    profileLoadFailed:
      "ユーザー情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
    profileNotFound: "ユーザー情報がありません。",
    profileUpdateFailed:
      "ユーザー情報を更新できませんでした。しばらくしてからもう一度お試しください。",
    profileUpdateRequired: "更新するユーザー情報を 1 つ以上指定してください。",
    scopeMismatch: "ほかのユーザーの情報は変更できません。",
    transactionColorSchemeInvalid: "正しい収支の配色を選んでください。",
    transactionColorSchemeUpdateFailed:
      "収支の配色を保存できませんでした。しばらくしてからもう一度お試しください。",
    pickerColumnsInvalid: "1 行の表示数は 3～6 から選んでください。",
    pickerFrequentCountInvalid:
      "よく使う項目の表示数は 3～24 から選んでください。",
    pickerColumnsUpdateFailed:
      "表示数を保存できませんでした。しばらくしてからもう一度お試しください。",
    homeGreetingSettingsInvalid: "正しいあいさつの設定を選んでください。",
    homeGreetingSettingsUpdateFailed:
      "あいさつの設定を保存できませんでした。しばらくしてからもう一度お試しください。",
    ownEntryTimeSpanLoadFailed:
      "記録の履歴を読み込めませんでした。しばらくしてからもう一度お試しください。",
    localeInvalid: "正しい言語を選んでください。",
    localeUpdateFailed:
      "言語の設定を保存できませんでした。しばらくしてからもう一度お試しください。",
    themeKeyInvalid: "正しいテーマを選んでください。",
    themeKeyUpdateFailed:
      "テーマを保存できませんでした。しばらくしてからもう一度お試しください。",
    userInactive: "このユーザーは停止されています。",
  },
  ledgerDisplayNameConflictReasons: {
    display_name_placeholder_conflict:
      "家計簿に同じ名前の招待待ちメンバーがいます",
  },
} as const satisfies LocaleMessages["userErrors"];
