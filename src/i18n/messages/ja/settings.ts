import type { LocaleMessages } from "../../localeMessagesType";

export const settings = {
  comingSoonMessage: "準備中です",
  page: {
    title: "マイページ",
  },
  preferencesPage: {
    title: "アプリの設定",
    backToSettings: "設定に戻る",
    entriesLabel: "設定項目",
    loading: "アプリの設定を読み込み中",
  },
  preferencesEntry: {
    theme: "テーマ",
    transactionColors: "収支の色",
    language: "言語",
    currentLanguage: "日本語",
  },
  profilePage: {
    title: "プロフィール",
    backToSettings: "設定に戻る",
    loading: "プロフィールを読み込み中",
    summaryLabel: "アカウント情報",
    profileGroupLabel: "プロフィール",
    securityGroupLabel: "アカウントのセキュリティ",
    toolsGroupLabel: "その他",
    accountActionsGroupLabel: "アカウントの操作",
  },
  profileEntry: {
    nickname: "ニックネームを変更",
    password: "パスワードを変更",
    accountBinding: "アカウント連携",
    temporaryMemo: "一時メモ",
    apiTokens: "API トークン",
    logout: "ログアウト",
  },
  profileAvatarUploader: {
    changeAvatar: "アイコンを変更",
    uploading: "アイコンをアップロード中",
    successTitle: "アイコンを変更しました",
    failureTitle: "アイコンを変更できませんでした",
  },
  profileNicknameDialog: {
    title: "ニックネームを変更",
    label: "ニックネーム",
    helperText: "100 文字まで",
    cancel: "キャンセル",
    save: "保存",
    successTitle: "ニックネームを保存しました",
    failureTitle: "ニックネームを保存できませんでした",
  },
  ledgerNicknameSyncDialog: {
    title: "次の家計簿のニックネームも変更しますか？",
    description:
      "チェックした家計簿のニックネームは「{displayName}」に変わり、チェックしていない家計簿は今のままです。",
    currentNickname: "現在のニックネーム：{displayName}",
    listLabel: "ニックネームを変更する家計簿",
    selectAll: "すべて選択",
    selectNone: "すべて解除",
    onlyPersonal: "個人のニックネームだけ変更",
    confirm: "決定",
  },
  profilePasswordDialog: {
    title: "パスワードを変更",
    description:
      "ご本人の操作か確認するため、ログイン用メールアドレス{hasEmail, select, true {「{email}」} other {}}に 6 桁の認証コードを送ります。",
    sendOtp: "認証コードを送信",
    resendOtp: "認証コードを再送",
    resendCooldown: "{seconds} 秒後に再送できます",
    tokenLabel: "認証コード",
    passwordLabel: "新しいパスワード",
    passwordConfirmLabel: "新しいパスワード（確認）",
    cancel: "キャンセル",
    save: "保存",
    successTitle: "パスワードを変更しました",
    failureTitle: "パスワードを変更できませんでした",
    sendFailureTitle: "認証コードを送信できませんでした",
  },
  profileAccountLinking: {
    google: "Google",
    linkedStatus:
      "{hasEmail, select, true {連携済み（{email}）} other {連携済み}}",
    unlinkedStatus: "未連携",
    unlinkConfirmDescription:
      "解除すると、Google アカウント{hasEmail, select, true {「{email}」} other {}}でこのアカウントにログインできなくなります。現在のログイン状態はそのままです。",
    link: "連携",
    unlink: "連携を解除",
    unlinkConfirmTitle: "Google との連携を解除しますか？",
    linkSuccessTitle: "Google アカウントを連携しました",
    linkFailureTitle: "Google アカウントを連携できませんでした",
    unlinkSuccessTitle: "Google との連携を解除しました",
  },
} as const satisfies LocaleMessages["settings"];
