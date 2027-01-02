import type { LocaleMessages } from "../../localeMessagesType";

export const authErrors = {
  registerError: {
    duplicateEmail:
      "This email is already registered. Log in instead, or use another email.",
    emailCheckRateLimited: "Too many email checks. Please try again later.",
    emailRequired: "Enter your email.",
    fallback: "Sign-up failed. Check your email and password and try again.",
    fieldsRequired: "Enter a nickname, email, and password.",
    invalidEmail: "That email doesn't look right. Check it and try again.",
    rateLimited: "Too many sign-up requests. Wait a moment and try again.",
    serviceUnavailable:
      "Sign-up is temporarily unavailable. Please try again later.",
    signupDisabled:
      "New sign-ups are not open right now. Please try again later.",
    weakPassword: "Password is too weak. {passwordRuleMessage}",
  },
  registerOtp: {
    appUserSyncFailed:
      "There was a problem syncing your sign-up. Log in later to check.",
    fieldsRequired: "Enter your email and code.",
    invalidOtp: "The code is wrong or expired. Request a new one",
    rateLimited: "Too many codes sent. Please try again later",
    resendFailed: "Could not send the code. Please try again later.",
    serviceError: "Service error. Please try again later",
    sessionInvalid: "Your session is invalid. Please log in again.",
    success:
      "If this email can be registered, we sent a code. Check your inbox.",
    tooManyAttempts: "Too many wrong codes. Request a new one",
    turnstileFailed: "Human verification failed. Please try again later",
    verifyServiceUnavailable:
      "Code verification is temporarily unavailable. Please try again later.",
  },
  passwordChange: {
    emailUnavailable:
      "This account has no login email, so a code cannot be sent.",
    invalidOtp:
      "The code is wrong or expired (valid for 10 minutes). Check it and enter it again, or request a new code.",
    otpFormatInvalid: "Enter the 6-digit code.",
    otpSendFailed: "Could not send the code. Please try again later.",
    otpSendRateLimited: "Too many codes sent. Please try again later.",
    otpVerifyRateLimited: "Too many code attempts. Please try again later.",
    passwordMismatch: "The new passwords do not match.",
    passwordUpdateFailed:
      "Could not change the password. Please try again later.",
    samePassword:
      "The new password must differ from the current one. Request a new code and try again.",
    sessionInvalid: "Your session has expired. Please log in again.",
    userMismatch:
      "The code doesn't match the account you're logged in to, so the password was not changed. Log in again and retry.",
  },
  googleIdentityLink: {
    alreadyLinked:
      "This account is already linked to Google. Refresh the page to check.",
    callbackFailed: "Google linking did not finish. Please try again later.",
    cancelled: "Google authorization was cancelled, so nothing was linked.",
    emailConflict:
      "Unlinking would make this account's email conflict with another account, so it can't be unlinked right now.",
    identityAlreadyExists:
      "This Google account is used by another {appName} account and cannot be linked here. Try another Google account.",
    notLinked:
      "This account is not linked to Google. Refresh the page to check.",
    onlyLoginIdentity:
      "Google is the only way to log in to this account, so it cannot be unlinked. Accounts created with Google must stay linked even if a password is set.",
    startFailed: "Can't connect to Google right now. Please try again later.",
    statusLoadFailed: "Could not load linking status. Please try again later.",
    unavailable: "Google linking is not available yet.",
    unlinkFailed: "Could not unlink. Please try again later.",
  },
  loginError: {
    fieldsRequired: "Enter your email and password.",
    invalidCredentials: "Incorrect email or password.",
    serviceUnavailable:
      "Login is temporarily unavailable. Please try again later.",
  },
  authSessionError: {
    loadFailed: "Could not load your session. Please try again later.",
  },
  authSecurityError: {
    attemptRecordFailed:
      "Could not save the security record. Please try again later.",
    attemptRowsInvalid:
      "Security records are malformed. Please try again later.",
    availabilityCheckLoadFailed:
      "Could not load email check records. Please try again later.",
    emailCheckFailed:
      "Could not check whether the email is available. Please try again later.",
    sendRecordInvalid:
      "Code send records are malformed. Please try again later.",
    sendRecordLoadFailed:
      "Could not load code send records. Please try again later.",
    verifyFailureCountFailed:
      "Could not load code verification records. Please try again later.",
  },
  googleOAuthError: {
    cancelled:
      "Google authorization was cancelled. You can try again or use email instead.",
    callbackIncomplete:
      "Google sign-in didn’t finish. Please try again or use email instead.",
    startFailed:
      "Can’t connect to Google right now. Please try again later or use email instead.",
    callbackFailed: "Google login failed to complete. Please try again later.",
    startUnavailable:
      "Google login is temporarily unavailable. Please try again later.",
  },
  turnstileError: {
    serviceUnavailable:
      "Security verification is temporarily unavailable. Please try again later.",
  },
} as const satisfies LocaleMessages["authErrors"];
