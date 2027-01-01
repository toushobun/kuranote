import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

export const registerFormMessages = {
  labels: translatedMessages({
    displayName: "registerForm.labels.displayName",
    email: "registerForm.labels.email",
    otp: "registerForm.labels.otp",
    password: "registerForm.labels.password",
    passwordConfirm: "registerForm.labels.passwordConfirm",
  }),
  messages: translatedMessages({
    emailCheckFailed: "registerForm.messages.emailCheckFailed",
    emailChecking: "registerForm.messages.emailChecking",
    emailAvailable: "registerForm.messages.emailAvailable",
    emailAlreadyRegisteredPrefix:
      "registerForm.messages.emailAlreadyRegisteredPrefix",
    emailAlreadyRegisteredLinkText:
      "registerForm.messages.emailAlreadyRegisteredLinkText",
    modifyRequired: "registerForm.messages.modifyRequired",
    redirecting: "registerForm.messages.redirecting",
    submitOtpLocked: "registerForm.messages.submitOtpLocked",
    turnstileError: "registerForm.messages.turnstileError",
    turnstileLoadFailed: "registerForm.messages.turnstileLoadFailed",
    turnstileLoadTimeout: "registerForm.messages.turnstileLoadTimeout",
  }),
  get modifyRegisterInfo() {
    return translate("registerForm.modifyRegisterInfo");
  },
  get requestOtp() {
    return translate("registerForm.requestOtp");
  },
  get resendOtp() {
    return translate("registerForm.resendOtp");
  },
  get retryTurnstile() {
    return translate("registerForm.retryTurnstile");
  },
  get submitOtp() {
    return translate("registerForm.submitOtp");
  },
  get otpInstruction() {
    return translate("registerForm.otpInstruction");
  },
  getInitialCooldownText: (cooldownSeconds: number) =>
    translate("registerForm.getInitialCooldownText", {
      cooldownSeconds: String(cooldownSeconds),
    }),
  getRemainingAttemptsText: (remainingAttempts: number) =>
    translate("registerForm.getRemainingAttemptsText", {
      remainingAttempts: String(remainingAttempts),
    }),
  getResendCooldownText: (cooldownSeconds: number) =>
    translate("registerForm.getResendCooldownText", {
      cooldownSeconds: String(cooldownSeconds),
    }),
} as const;
