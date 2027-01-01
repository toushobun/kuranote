import { translatedMessages } from "i18n/translatedMessages";

export const ledgerCreateErrorCodes = {
  authRequired: "auth_required",
  createFailed: "create_failed",
  currencyInvalid: "currency_invalid",
  displayColorInvalid: "display_color_invalid",
  displayNameRequired: "display_name_required",
  displayNameTooLong: "display_name_too_long",
  nameRequired: "name_required",
  nameTooLong: "name_too_long",
  userInactive: "user_inactive",
} as const;

export type LedgerCreateErrorCode =
  (typeof ledgerCreateErrorCodes)[keyof typeof ledgerCreateErrorCodes];

export const ledgerCreateErrorMessages: Record<LedgerCreateErrorCode, string> =
  translatedMessages({
    [ledgerCreateErrorCodes.authRequired]:
      "ledgerCreateErrors.ledgerCreateError.authRequired",
    [ledgerCreateErrorCodes.createFailed]:
      "ledgerCreateErrors.ledgerCreateError.createFailed",
    [ledgerCreateErrorCodes.currencyInvalid]:
      "ledgerCreateErrors.ledgerCreateError.currencyInvalid",
    [ledgerCreateErrorCodes.displayColorInvalid]:
      "ledgerCreateErrors.ledgerCreateError.displayColorInvalid",
    [ledgerCreateErrorCodes.displayNameRequired]:
      "ledgerCreateErrors.ledgerCreateError.displayNameRequired",
    [ledgerCreateErrorCodes.displayNameTooLong]:
      "ledgerCreateErrors.ledgerCreateError.displayNameTooLong",
    [ledgerCreateErrorCodes.nameRequired]:
      "ledgerCreateErrors.ledgerCreateError.nameRequired",
    [ledgerCreateErrorCodes.nameTooLong]:
      "ledgerCreateErrors.ledgerCreateError.nameTooLong",
    [ledgerCreateErrorCodes.userInactive]:
      "ledgerCreateErrors.ledgerCreateError.userInactive",
  });

/** 账本创建默认值读取查询失败时的文案。 */
export const ledgerCreateLoadErrorMessages = translatedMessages({
  userProfileLoadFailed:
    "ledgerCreateErrors.ledgerCreateLoadError.userProfileLoadFailed",
});

/** 账本创建写入查询失败时的文案。 */
export const ledgerCreateWriteErrorMessages = translatedMessages({
  createFailed: "ledgerCreateErrors.ledgerCreateWriteError.createFailed",
});
