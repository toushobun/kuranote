import {
  passwordRuleMessage,
  registerValidationMessages,
} from "lib/validators/auth";
import { appName } from "config/appName";
import { translate } from "i18n/translate";

export const registerErrorMessages = {
  displayNameTooLong: registerValidationMessages.displayNameTooLong,
  duplicateEmail: translate("authErrors.registerError.duplicateEmail"),
  emailCheckRateLimited: translate(
    "authErrors.registerError.emailCheckRateLimited",
  ),
  emailFormatInvalid: registerValidationMessages.emailFormatInvalid,
  emailRequired: translate("authErrors.registerError.emailRequired"),
  emailTooLong: registerValidationMessages.emailTooLong,
  fallback: translate("authErrors.registerError.fallback"),
  fieldsRequired: translate("authErrors.registerError.fieldsRequired"),
  invalidEmail: translate("authErrors.registerError.invalidEmail"),
  passwordConfirmationMismatch:
    registerValidationMessages.passwordConfirmationMismatch,
  passwordConfirmTooLong: registerValidationMessages.passwordConfirmTooLong,
  passwordTooLong: registerValidationMessages.passwordTooLong,
  rateLimited: translate("authErrors.registerError.rateLimited"),
  serviceUnavailable: translate("authErrors.registerError.serviceUnavailable"),
  signupDisabled: translate("authErrors.registerError.signupDisabled"),
  weakPassword: translate("authErrors.registerError.weakPassword", {
    passwordRuleMessage: String(passwordRuleMessage),
  }),
} as const;

export const registerOtpMessages = {
  appUserSyncFailed: translate("authErrors.registerOtp.appUserSyncFailed"),
  fieldsRequired: translate("authErrors.registerOtp.fieldsRequired"),
  invalidOtp: translate("authErrors.registerOtp.invalidOtp"),
  otpFormatInvalid: registerValidationMessages.otpFormatInvalid,
  rateLimited: translate("authErrors.registerOtp.rateLimited"),
  resendFailed: translate("authErrors.registerOtp.resendFailed"),
  serviceError: translate("authErrors.registerOtp.serviceError"),
  sessionInvalid: translate("authErrors.registerOtp.sessionInvalid"),
  success: translate("authErrors.registerOtp.success"),
  tooManyAttempts: translate("authErrors.registerOtp.tooManyAttempts"),
  turnstileFailed: translate("authErrors.registerOtp.turnstileFailed"),
  verifyServiceUnavailable: translate(
    "authErrors.registerOtp.verifyServiceUnavailable",
  ),
} as const;

/** 个人主页修改密码（邮箱验证码 + 新密码）流程的安全文案。 */
export const passwordChangeMessages = {
  emailUnavailable: translate("authErrors.passwordChange.emailUnavailable"),
  invalidOtp: translate("authErrors.passwordChange.invalidOtp"),
  otpFormatInvalid: translate("authErrors.passwordChange.otpFormatInvalid"),
  otpSendFailed: translate("authErrors.passwordChange.otpSendFailed"),
  otpSendRateLimited: translate("authErrors.passwordChange.otpSendRateLimited"),
  otpVerifyRateLimited: translate(
    "authErrors.passwordChange.otpVerifyRateLimited",
  ),
  passwordMismatch: translate("authErrors.passwordChange.passwordMismatch"),
  passwordTooLong: registerErrorMessages.passwordTooLong,
  passwordUpdateFailed: translate(
    "authErrors.passwordChange.passwordUpdateFailed",
  ),
  samePassword: translate("authErrors.passwordChange.samePassword"),
  sessionInvalid: translate("authErrors.passwordChange.sessionInvalid"),
  userMismatch: translate("authErrors.passwordChange.userMismatch"),
  weakPassword: registerErrorMessages.weakPassword,
} as const;

/** 个人主页 Google 账号绑定 / 解除绑定流程的安全文案。 */
export const googleIdentityLinkMessages = {
  alreadyLinked: translate("authErrors.googleIdentityLink.alreadyLinked"),
  callbackFailed: translate("authErrors.googleIdentityLink.callbackFailed"),
  cancelled: translate("authErrors.googleIdentityLink.cancelled"),
  emailConflict: translate("authErrors.googleIdentityLink.emailConflict"),
  identityAlreadyExists: translate(
    "authErrors.googleIdentityLink.identityAlreadyExists",
    { appName: String(appName) },
  ),
  notLinked: translate("authErrors.googleIdentityLink.notLinked"),
  onlyLoginIdentity: translate(
    "authErrors.googleIdentityLink.onlyLoginIdentity",
  ),
  sessionInvalid: passwordChangeMessages.sessionInvalid,
  startFailed: translate("authErrors.googleIdentityLink.startFailed"),
  statusLoadFailed: translate("authErrors.googleIdentityLink.statusLoadFailed"),
  unavailable: translate("authErrors.googleIdentityLink.unavailable"),
  unlinkFailed: translate("authErrors.googleIdentityLink.unlinkFailed"),
} as const;

/** 邮箱密码登录流程的安全文案。 */
export const loginErrorMessages = {
  fieldsRequired: translate("authErrors.loginError.fieldsRequired"),
  invalidCredentials: translate("authErrors.loginError.invalidCredentials"),
  serviceUnavailable: translate("authErrors.loginError.serviceUnavailable"),
} as const;

/** 读取当前登录用户失败时的文案，登录、注册、修改密码与 Google 绑定共用。 */
export const authSessionErrorMessages = {
  loadFailed: translate("authErrors.authSessionError.loadFailed"),
} as const;

/** 注册验证码发送、校验与邮箱检查的安全记录读写失败时的文案。 */
export const authSecurityErrorMessages = {
  attemptRecordFailed: translate(
    "authErrors.authSecurityError.attemptRecordFailed",
  ),
  attemptRowsInvalid: translate(
    "authErrors.authSecurityError.attemptRowsInvalid",
  ),
  availabilityCheckLoadFailed: translate(
    "authErrors.authSecurityError.availabilityCheckLoadFailed",
  ),
  emailCheckFailed: translate("authErrors.authSecurityError.emailCheckFailed"),
  sendRecordInvalid: translate(
    "authErrors.authSecurityError.sendRecordInvalid",
  ),
  sendRecordLoadFailed: translate(
    "authErrors.authSecurityError.sendRecordLoadFailed",
  ),
  verifyFailureCountFailed: translate(
    "authErrors.authSecurityError.verifyFailureCountFailed",
  ),
} as const;

/** Google 登录 / 注册发起与 OAuth 回调处理失败时的文案。 */
export const googleOAuthErrorMessages = {
  callbackFailed: translate("authErrors.googleOAuthError.callbackFailed"),
  startUnavailable: translate("authErrors.googleOAuthError.startUnavailable"),
} as const;

/** 注册人机验证（Cloudflare Turnstile）服务不可用时的文案。 */
export const turnstileErrorMessages = {
  serviceUnavailable: translate("authErrors.turnstileError.serviceUnavailable"),
} as const;
