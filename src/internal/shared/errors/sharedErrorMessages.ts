import { translate } from "i18n/translate";

export const sharedErrorMessages = {
  authRequired: translate("sharedErrors.sharedError.authRequired"),
  internalError: translate("sharedErrors.sharedError.internalError"),
  originInvalid: translate("sharedErrors.sharedError.originInvalid"),
  validationInvalid: translate("sharedErrors.sharedError.validationInvalid"),
} as const;
