import type { LocaleMessages } from "../../localeMessagesType";

export const registerForm = {
  labels: {
    displayName: "Nickname",
    email: "Email",
    otp: "Code",
    password: "Password",
    passwordConfirm: "Confirm password",
  },
  messages: {
    emailCheckFailed:
      "Could not check whether this email is available. Please try again later.",
    emailChecking: "Checking email",
    emailAvailable: "This email is available",
    emailAlreadyRegisteredPrefix: "This email is already registered. Go to",
    emailAlreadyRegisteredLinkText: "log in",
    modifyRequired: "Your details changed. Please request a new code",
    redirecting: "Registered. Redirecting...",
    submitOtpLocked: "No code attempts left. Please request a new code.",
    turnstileError:
      "Human verification failed. Refresh the page and try again.",
    turnstileLoadFailed:
      "Human verification failed to load. Check your connection and refresh the page.",
    turnstileLoadTimeout:
      "Human verification timed out. Check your connection and refresh the page.",
  },
  modifyRegisterInfo: "Edit details",
  requestOtp: "Get code",
  resendOtp: "Resend code",
  retryTurnstile: "Reload verification",
  submitOtp: "Finish sign-up",
  otpInstruction: "Enter the 6-digit code from the email.",
  getInitialCooldownText:
    "You can request a new code in {cooldownSeconds} seconds.",
  getRemainingAttemptsText: "Attempts left: {remainingAttempts}",
  getResendCooldownText: "You can resend in {cooldownSeconds} seconds.",
} as const satisfies LocaleMessages["registerForm"];
