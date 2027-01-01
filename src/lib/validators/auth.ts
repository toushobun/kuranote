import { translate } from "i18n/translate";

export const displayNameMaxLength = 50;
export const emailMaxLength = 255;
export const passwordMaxLength = 72;
export function getPasswordRuleMessage(): string {
  return translate("authValidators.passwordRuleMessage");
}
export function getPasswordRuleText(): string {
  return translate("authValidators.passwordRuleText");
}

/** 注册表单校验文案，浏览器端表单与服务端注册校验共用。 */
export const registerValidationMessages = {
  get displayNameTooLong() {
    return translate("authValidators.registerValidation.displayNameTooLong", {
      displayNameMaxLength: String(displayNameMaxLength),
    });
  },
  get emailFormatInvalid() {
    return translate("authValidators.registerValidation.emailFormatInvalid");
  },
  get emailTooLong() {
    return translate("authValidators.registerValidation.emailTooLong", {
      emailMaxLength: String(emailMaxLength),
    });
  },
  get otpFormatInvalid() {
    return translate("authValidators.registerValidation.otpFormatInvalid");
  },
  get passwordConfirmationMismatch() {
    return translate(
      "authValidators.registerValidation.passwordConfirmationMismatch",
    );
  },
  get passwordConfirmTooLong() {
    return translate(
      "authValidators.registerValidation.passwordConfirmTooLong",
      { passwordMaxLength: String(passwordMaxLength) },
    );
  },
  get passwordTooLong() {
    return translate("authValidators.registerValidation.passwordTooLong", {
      passwordMaxLength: String(passwordMaxLength),
    });
  },
} as const;

export function isValidRegisterPassword(password: string) {
  return (
    password.length >= 8 &&
    password.length <= passwordMaxLength &&
    /[A-Za-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

export function isValidEmailFormat(email: string) {
  const atIndex = email.indexOf("@");
  const dotIndex = email.lastIndexOf(".");

  return atIndex > 0 && dotIndex > atIndex + 1 && dotIndex < email.length - 1;
}
