import { translate } from "i18n/translate";

export const registerFormMessages = {
  labels: {
    displayName: translate("registerForm.labels.displayName"),
    email: translate("registerForm.labels.email"),
    otp: translate("registerForm.labels.otp"),
    password: translate("registerForm.labels.password"),
    passwordConfirm: translate("registerForm.labels.passwordConfirm"),
  },
  messages: {
    emailCheckFailed: translate("registerForm.messages.emailCheckFailed"),
    emailChecking: translate("registerForm.messages.emailChecking"),
    emailAvailable: translate("registerForm.messages.emailAvailable"),
    emailAlreadyRegisteredPrefix: translate(
      "registerForm.messages.emailAlreadyRegisteredPrefix",
    ),
    emailAlreadyRegisteredLinkText: translate(
      "registerForm.messages.emailAlreadyRegisteredLinkText",
    ),
    modifyRequired: translate("registerForm.messages.modifyRequired"),
    redirecting: translate("registerForm.messages.redirecting"),
    submitOtpLocked: translate("registerForm.messages.submitOtpLocked"),
    turnstileError: translate("registerForm.messages.turnstileError"),
    turnstileLoadFailed: translate("registerForm.messages.turnstileLoadFailed"),
    turnstileLoadTimeout: translate(
      "registerForm.messages.turnstileLoadTimeout",
    ),
  },
  modifyRegisterInfo: translate("registerForm.modifyRegisterInfo"),
  requestOtp: translate("registerForm.requestOtp"),
  resendOtp: translate("registerForm.resendOtp"),
  retryTurnstile: translate("registerForm.retryTurnstile"),
  submitOtp: translate("registerForm.submitOtp"),
  otpInstruction: translate("registerForm.otpInstruction"),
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
