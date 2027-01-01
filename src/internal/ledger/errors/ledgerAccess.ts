import { translate } from "i18n/translate";

/** 账本访问窄接口确认 active 成员资格失败时的文案。 */
export const ledgerAccessErrorMessages = {
  ledgerInaccessible: translate(
    "ledgerAccessErrors.ledgerAccessError.ledgerInaccessible",
  ),
} as const;
