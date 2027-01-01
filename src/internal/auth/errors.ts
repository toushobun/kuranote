import {
  getPasswordRuleMessage,
  registerValidationMessages,
} from "lib/validators/auth";
import { getAppName } from "config/appName";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

export const registerErrorMessages = {
  get displayNameTooLong() {
    return registerValidationMessages.displayNameTooLong;
  },
  get duplicateEmail() {
    return translate("authErrors.registerError.duplicateEmail");
  },
  get emailCheckRateLimited() {
    return translate("authErrors.registerError.emailCheckRateLimited");
  },
  get emailFormatInvalid() {
    return registerValidationMessages.emailFormatInvalid;
  },
  get emailRequired() {
    return translate("authErrors.registerError.emailRequired");
  },
  get emailTooLong() {
    return registerValidationMessages.emailTooLong;
  },
  get fallback() {
    return translate("authErrors.registerError.fallback");
  },
  get fieldsRequired() {
    return translate("authErrors.registerError.fieldsRequired");
  },
  get invalidEmail() {
    return translate("authErrors.registerError.invalidEmail");
  },
  get passwordConfirmationMismatch() {
    return registerValidationMessages.passwordConfirmationMismatch;
  },
  get passwordConfirmTooLong() {
    return registerValidationMessages.passwordConfirmTooLong;
  },
  get passwordTooLong() {
    return registerValidationMessages.passwordTooLong;
  },
  get rateLimited() {
    return translate("authErrors.registerError.rateLimited");
  },
  get serviceUnavailable() {
    return translate("authErrors.registerError.serviceUnavailable");
  },
  get signupDisabled() {
    return translate("authErrors.registerError.signupDisabled");
  },
  get weakPassword() {
    return translate("authErrors.registerError.weakPassword", {
      passwordRuleMessage: getPasswordRuleMessage(),
    });
  },
} as const;

export const registerOtpMessages = {
  get appUserSyncFailed() {
    return translate("authErrors.registerOtp.appUserSyncFailed");
  },
  get fieldsRequired() {
    return translate("authErrors.registerOtp.fieldsRequired");
  },
  get invalidOtp() {
    return translate("authErrors.registerOtp.invalidOtp");
  },
  get otpFormatInvalid() {
    return registerValidationMessages.otpFormatInvalid;
  },
  get rateLimited() {
    return translate("authErrors.registerOtp.rateLimited");
  },
  get resendFailed() {
    return translate("authErrors.registerOtp.resendFailed");
  },
  get serviceError() {
    return translate("authErrors.registerOtp.serviceError");
  },
  get sessionInvalid() {
    return translate("authErrors.registerOtp.sessionInvalid");
  },
  get success() {
    return translate("authErrors.registerOtp.success");
  },
  get tooManyAttempts() {
    return translate("authErrors.registerOtp.tooManyAttempts");
  },
  get turnstileFailed() {
    return translate("authErrors.registerOtp.turnstileFailed");
  },
  get verifyServiceUnavailable() {
    return translate("authErrors.registerOtp.verifyServiceUnavailable");
  },
} as const;

/** 个人主页修改密码（邮箱验证码 + 新密码）流程的安全文案。 */
export const passwordChangeMessages = {
  get emailUnavailable() {
    return translate("authErrors.passwordChange.emailUnavailable");
  },
  get invalidOtp() {
    return translate("authErrors.passwordChange.invalidOtp");
  },
  get otpFormatInvalid() {
    return translate("authErrors.passwordChange.otpFormatInvalid");
  },
  get otpSendFailed() {
    return translate("authErrors.passwordChange.otpSendFailed");
  },
  get otpSendRateLimited() {
    return translate("authErrors.passwordChange.otpSendRateLimited");
  },
  get otpVerifyRateLimited() {
    return translate("authErrors.passwordChange.otpVerifyRateLimited");
  },
  get passwordMismatch() {
    return translate("authErrors.passwordChange.passwordMismatch");
  },
  get passwordTooLong() {
    return registerErrorMessages.passwordTooLong;
  },
  get passwordUpdateFailed() {
    return translate("authErrors.passwordChange.passwordUpdateFailed");
  },
  get samePassword() {
    return translate("authErrors.passwordChange.samePassword");
  },
  get sessionInvalid() {
    return translate("authErrors.passwordChange.sessionInvalid");
  },
  get userMismatch() {
    return translate("authErrors.passwordChange.userMismatch");
  },
  get weakPassword() {
    return registerErrorMessages.weakPassword;
  },
} as const;

/** 个人主页 Google 账号绑定 / 解除绑定流程的安全文案。 */
export const googleIdentityLinkMessages = {
  get alreadyLinked() {
    return translate("authErrors.googleIdentityLink.alreadyLinked");
  },
  get callbackFailed() {
    return translate("authErrors.googleIdentityLink.callbackFailed");
  },
  get cancelled() {
    return translate("authErrors.googleIdentityLink.cancelled");
  },
  get emailConflict() {
    return translate("authErrors.googleIdentityLink.emailConflict");
  },
  get identityAlreadyExists() {
    return translate("authErrors.googleIdentityLink.identityAlreadyExists", {
      appName: getAppName(),
    });
  },
  get notLinked() {
    return translate("authErrors.googleIdentityLink.notLinked");
  },
  get onlyLoginIdentity() {
    return translate("authErrors.googleIdentityLink.onlyLoginIdentity");
  },
  get sessionInvalid() {
    return passwordChangeMessages.sessionInvalid;
  },
  get startFailed() {
    return translate("authErrors.googleIdentityLink.startFailed");
  },
  get statusLoadFailed() {
    return translate("authErrors.googleIdentityLink.statusLoadFailed");
  },
  get unavailable() {
    return translate("authErrors.googleIdentityLink.unavailable");
  },
  get unlinkFailed() {
    return translate("authErrors.googleIdentityLink.unlinkFailed");
  },
} as const;

/** 邮箱密码登录流程的安全文案。 */
export const loginErrorMessages = translatedMessages({
  fieldsRequired: "authErrors.loginError.fieldsRequired",
  invalidCredentials: "authErrors.loginError.invalidCredentials",
  serviceUnavailable: "authErrors.loginError.serviceUnavailable",
});

/** 读取当前登录用户失败时的文案，登录、注册、修改密码与 Google 绑定共用。 */
export const authSessionErrorMessages = translatedMessages({
  loadFailed: "authErrors.authSessionError.loadFailed",
});

/** 注册验证码发送、校验与邮箱检查的安全记录读写失败时的文案。 */
export const authSecurityErrorMessages = translatedMessages({
  attemptRecordFailed: "authErrors.authSecurityError.attemptRecordFailed",
  attemptRowsInvalid: "authErrors.authSecurityError.attemptRowsInvalid",
  availabilityCheckLoadFailed:
    "authErrors.authSecurityError.availabilityCheckLoadFailed",
  emailCheckFailed: "authErrors.authSecurityError.emailCheckFailed",
  sendRecordInvalid: "authErrors.authSecurityError.sendRecordInvalid",
  sendRecordLoadFailed: "authErrors.authSecurityError.sendRecordLoadFailed",
  verifyFailureCountFailed:
    "authErrors.authSecurityError.verifyFailureCountFailed",
});

/** Google 登录 / 注册发起与 OAuth 回调处理失败时的文案。 */
export const googleOAuthErrorMessages = translatedMessages({
  callbackFailed: "authErrors.googleOAuthError.callbackFailed",
  startUnavailable: "authErrors.googleOAuthError.startUnavailable",
});

/** 注册人机验证（Cloudflare Turnstile）服务不可用时的文案。 */
export const turnstileErrorMessages = translatedMessages({
  serviceUnavailable: "authErrors.turnstileError.serviceUnavailable",
});
