import type { LocaleMessages } from "../../localeMessagesType";

export const authErrors = {
  registerError: {
    duplicateEmail:
      "このメールアドレスはすでに登録されています。そのままログインするか、別のメールアドレスを使ってください。",
    emailCheckRateLimited:
      "メールアドレスの確認が多すぎます。しばらくしてからもう一度お試しください。",
    emailRequired: "メールアドレスを入力してください。",
    fallback:
      "登録できませんでした。メールアドレスとパスワードを確認してもう一度お試しください。",
    fieldsRequired:
      "ニックネーム、メールアドレス、パスワードを入力してください。",
    invalidEmail:
      "メールアドレスの形式が正しくないようです。確認してもう一度お試しください。",
    rateLimited:
      "登録のリクエストが多すぎます。少し待ってからもう一度お試しください。",
    serviceUnavailable:
      "登録サービスが一時的に使えません。しばらくしてからもう一度お試しください。",
    signupDisabled:
      "現在、新規登録を受け付けていません。しばらくしてからもう一度お試しください。",
    weakPassword: "パスワードの強度が足りません。{passwordRuleMessage}",
  },
  registerOtp: {
    appUserSyncFailed:
      "登録情報の同期に問題がありました。しばらくしてからログインして確認してください。",
    fieldsRequired: "メールアドレスと認証コードを入力してください。",
    invalidOtp: "認証コードが正しくないか期限切れです。取得し直してください",
    rateLimited:
      "認証コードの送信が多すぎます。しばらくしてからもう一度お試しください",
    resendFailed:
      "認証コードを送信できませんでした。しばらくしてからもう一度お試しください。",
    serviceError:
      "サービスでエラーが発生しました。しばらくしてからもう一度お試しください",
    sessionInvalid: "ログイン状態が無効です。もう一度ログインしてください。",
    success:
      "このメールアドレスで登録できる場合は、認証コードを送信しました。メールを確認してください。",
    tooManyAttempts: "認証コードの入力ミスが多すぎます。取得し直してください",
    turnstileFailed:
      "ロボットでないことの確認に失敗しました。しばらくしてからもう一度お試しください",
    verifyServiceUnavailable:
      "認証コードの確認サービスが一時的に使えません。しばらくしてからもう一度お試しください。",
  },
  passwordChange: {
    emailUnavailable:
      "このアカウントにはログイン用のメールアドレスがないため、認証コードを送れません。",
    invalidOtp:
      "認証コードが正しくないか期限切れです（有効期限 10 分）。確認して入力し直すか、認証コードを取得し直してください。",
    otpFormatInvalid: "6 桁の認証コードを入力してください。",
    otpSendFailed:
      "認証コードを送信できませんでした。しばらくしてからもう一度お試しください。",
    otpSendRateLimited:
      "認証コードの送信が多すぎます。しばらくしてからもう一度お試しください。",
    otpVerifyRateLimited:
      "認証コードの試行回数が多すぎます。しばらくしてからもう一度お試しください。",
    passwordMismatch: "2 回入力した新しいパスワードが一致しません。",
    passwordUpdateFailed:
      "パスワードを変更できませんでした。しばらくしてからもう一度お試しください。",
    samePassword:
      "新しいパスワードは現在のパスワードと違うものにしてください。認証コードを取得し直してからもう一度お試しください。",
    sessionInvalid:
      "ログインの有効期限が切れました。もう一度ログインしてください。",
    userMismatch:
      "認証コードが現在ログイン中のアカウントと一致しないため、パスワードは変更していません。もう一度ログインしてからお試しください。",
  },
  googleIdentityLink: {
    alreadyLinked:
      "このアカウントはすでに Google と連携しています。ページを再読み込みして確認してください。",
    callbackFailed:
      "Google アカウントの連携が完了しませんでした。しばらくしてからもう一度お試しください。",
    cancelled: "Google の認可をキャンセルしたため、連携していません。",
    emailConflict:
      "連携を解除するとメールアドレスがほかのアカウントと重複するため、今は解除できません。",
    identityAlreadyExists:
      "この Google アカウントはほかの{appName}アカウントで使われているため、このアカウントに連携できません。別の Google アカウントでお試しください。",
    notLinked:
      "このアカウントは Google と連携していません。ページを再読み込みして確認してください。",
    onlyLoginIdentity:
      "Google はこのアカウントの唯一のログイン方法のため、連携を解除できません。Google で登録したアカウントは、パスワードを設定していても Google との連携が必要です。",
    startFailed:
      "今は Google に接続できません。しばらくしてからもう一度お試しください。",
    statusLoadFailed:
      "アカウントの連携状態を読み込めませんでした。しばらくしてからもう一度お試しください。",
    unavailable: "Google アカウントの連携はまだ利用できません。",
    unlinkFailed:
      "連携を解除できませんでした。しばらくしてからもう一度お試しください。",
  },
  loginError: {
    fieldsRequired: "メールアドレスとパスワードを入力してください。",
    invalidCredentials: "メールアドレスまたはパスワードが正しくありません。",
    serviceUnavailable:
      "ログインサービスが一時的に使えません。しばらくしてからもう一度お試しください。",
  },
  authSessionError: {
    loadFailed:
      "ログイン状態を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  authSecurityError: {
    attemptRecordFailed:
      "認証のセキュリティ記録を保存できませんでした。しばらくしてからもう一度お試しください。",
    attemptRowsInvalid:
      "認証のセキュリティ記録の形式が正しくありません。しばらくしてからもう一度お試しください。",
    availabilityCheckLoadFailed:
      "メールアドレスの確認記録を読み込めませんでした。しばらくしてからもう一度お試しください。",
    emailCheckFailed:
      "メールアドレスが使えるか確認できませんでした。しばらくしてからもう一度お試しください。",
    sendRecordInvalid:
      "認証コードの送信記録の形式が正しくありません。しばらくしてからもう一度お試しください。",
    sendRecordLoadFailed:
      "認証コードの送信記録を読み込めませんでした。しばらくしてからもう一度お試しください。",
    verifyFailureCountFailed:
      "認証コードの確認記録を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  googleOAuthError: {
    cancelled:
      "Google の認証をキャンセルしました。もう一度お試しいただくか、メールアドレスでログインしてください。",
    callbackIncomplete:
      "Google ログインが完了しませんでした。もう一度お試しいただくか、メールアドレスでログインしてください。",
    startFailed:
      "Google に接続できません。しばらくしてからもう一度お試しいただくか、メールアドレスでログインしてください。",
    callbackFailed:
      "Google ログインの処理に失敗しました。しばらくしてからもう一度お試しください。",
    startUnavailable:
      "Google ログインは一時的に使えません。しばらくしてからもう一度お試しください。",
  },
  turnstileError: {
    serviceUnavailable:
      "セキュリティ確認サービスが一時的に使えません。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["authErrors"];
