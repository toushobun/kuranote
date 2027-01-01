export const authValidators = {
  passwordRuleMessage: "密码至少 8 位，并且需要同时包含字母和数字。",
  passwordRuleText: "8-72 位，且包含字母和数字",
  registerValidation: {
    displayNameTooLong: "昵称最多 {displayNameMaxLength} 个字符。",
    emailFormatInvalid: "邮箱格式有误",
    emailTooLong: "邮箱最多 {emailMaxLength} 个字符。",
    otpFormatInvalid: "请输入 6 位数字验证码",
    passwordConfirmationMismatch: "两次输入的密码不一致。",
    passwordConfirmTooLong: "确认密码最多 {passwordMaxLength} 个字符。",
    passwordTooLong: "密码最多 {passwordMaxLength} 个字符。",
  },
} as const;
