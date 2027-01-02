import type { LocaleMessages } from "../../localeMessagesType";

export const authValidators = {
  passwordRuleMessage:
    "パスワードは 8 文字以上で、英字と数字の両方を含めてください。",
  passwordRuleText: "8〜72 文字、英字と数字を含む",
  registerValidation: {
    displayNameTooLong:
      "ニックネームは {displayNameMaxLength} 文字以内で入力してください。",
    emailFormatInvalid: "メールアドレスの形式が正しくありません",
    emailTooLong:
      "メールアドレスは {emailMaxLength} 文字以内で入力してください。",
    otpFormatInvalid: "6 桁の認証コードを入力してください",
    passwordConfirmationMismatch: "パスワードが一致しません。",
    passwordConfirmTooLong:
      "確認用パスワードは {passwordMaxLength} 文字以内で入力してください。",
    passwordTooLong:
      "パスワードは {passwordMaxLength} 文字以内で入力してください。",
  },
} as const satisfies LocaleMessages["authValidators"];
