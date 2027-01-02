import type { LocaleMessages } from "../../localeMessagesType";

export const registerForm = {
  labels: {
    displayName: "ニックネーム",
    email: "メールアドレス",
    otp: "認証コード",
    password: "パスワード",
    passwordConfirm: "パスワード（確認）",
  },
  messages: {
    emailCheckFailed:
      "メールアドレスが使えるか確認できません。しばらくしてからもう一度お試しください。",
    emailChecking: "メールアドレスを確認中",
    emailAvailable: "このメールアドレスは使えます",
    emailAlreadyRegisteredPrefix: "このメールアドレスは登録済みです。",
    emailAlreadyRegisteredLinkText: "ログイン",
    modifyRequired: "登録内容が変わりました。認証コードを取得し直してください",
    redirecting: "登録が完了しました。移動しています...",
    submitOtpLocked:
      "認証コードの入力回数の上限に達しました。認証コードを取得し直してください。",
    turnstileError:
      "ロボットでないことの確認に失敗しました。ページを再読み込みしてもう一度お試しください。",
    turnstileLoadFailed:
      "ロボットでないことの確認を読み込めませんでした。接続を確認してページを再読み込みしてください。",
    turnstileLoadTimeout:
      "ロボットでないことの確認の読み込みがタイムアウトしました。接続を確認してページを再読み込みしてください。",
  },
  modifyRegisterInfo: "登録内容を変更",
  requestOtp: "認証コードを取得",
  resendOtp: "認証コードを再送",
  retryTurnstile: "確認を再読み込み",
  submitOtp: "登録を完了",
  otpInstruction: "メールに届いた 6 桁の認証コードを入力してください。",
  getInitialCooldownText:
    "{cooldownSeconds} 秒後に認証コードを再取得できます。",
  getRemainingAttemptsText: "残りの試行回数：{remainingAttempts}",
  getResendCooldownText: "{cooldownSeconds} 秒後に再送できます。",
} as const satisfies LocaleMessages["registerForm"];
