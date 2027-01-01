import { translate } from "i18n/translate";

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
  {
    [ledgerCreateErrorCodes.authRequired]: translate(
      "ledgerCreateErrors.ledgerCreateError.authRequired",
    ),
    [ledgerCreateErrorCodes.createFailed]: translate(
      "ledgerCreateErrors.ledgerCreateError.createFailed",
    ),
    [ledgerCreateErrorCodes.currencyInvalid]: translate(
      "ledgerCreateErrors.ledgerCreateError.currencyInvalid",
    ),
    [ledgerCreateErrorCodes.displayColorInvalid]: translate(
      "ledgerCreateErrors.ledgerCreateError.displayColorInvalid",
    ),
    [ledgerCreateErrorCodes.displayNameRequired]: translate(
      "ledgerCreateErrors.ledgerCreateError.displayNameRequired",
    ),
    [ledgerCreateErrorCodes.displayNameTooLong]: translate(
      "ledgerCreateErrors.ledgerCreateError.displayNameTooLong",
    ),
    [ledgerCreateErrorCodes.nameRequired]: translate(
      "ledgerCreateErrors.ledgerCreateError.nameRequired",
    ),
    [ledgerCreateErrorCodes.nameTooLong]: translate(
      "ledgerCreateErrors.ledgerCreateError.nameTooLong",
    ),
    [ledgerCreateErrorCodes.userInactive]: translate(
      "ledgerCreateErrors.ledgerCreateError.userInactive",
    ),
  };

/** 账本创建默认值读取查询失败时的文案。 */
export const ledgerCreateLoadErrorMessages = {
  userProfileLoadFailed: translate(
    "ledgerCreateErrors.ledgerCreateLoadError.userProfileLoadFailed",
  ),
} as const;

/** 账本创建写入查询失败时的文案。 */
export const ledgerCreateWriteErrorMessages = {
  createFailed: translate(
    "ledgerCreateErrors.ledgerCreateWriteError.createFailed",
  ),
} as const;
