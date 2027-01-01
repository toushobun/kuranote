import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

export const currentLedgerErrorCodes = {
  ledgerInvalid: "ledger_invalid",
  updateFailed: "update_failed",
} as const;

export type CurrentLedgerErrorCode =
  (typeof currentLedgerErrorCodes)[keyof typeof currentLedgerErrorCodes];

export type CurrentLedgerValidationErrorCode =
  typeof currentLedgerErrorCodes.ledgerInvalid;

export function getCurrentLedgerAccessErrorMessage(): string {
  return translate("currentLedgerErrors.currentLedgerAccessErrorMessage");
}

export const currentLedgerErrorMessages: Record<
  CurrentLedgerErrorCode,
  string
> = translatedMessages({
  [currentLedgerErrorCodes.ledgerInvalid]:
    "currentLedgerErrors.currentLedgerError.ledgerInvalid",
  [currentLedgerErrorCodes.updateFailed]:
    "currentLedgerErrors.currentLedgerError.updateFailed",
});

/** 当前账本与账本列表读取查询失败时的文案。 */
export const currentLedgerLoadErrorMessages = translatedMessages({
  ledgerLoadFailed:
    "currentLedgerErrors.currentLedgerLoadError.ledgerLoadFailed",
  memberCountLoadFailed:
    "currentLedgerErrors.currentLedgerLoadError.memberCountLoadFailed",
  memberLoadFailed:
    "currentLedgerErrors.currentLedgerLoadError.memberLoadFailed",
});

/** 当前账本切换写入查询失败时的文案。 */
export const currentLedgerWriteErrorMessages = translatedMessages({
  updateFailed: "currentLedgerErrors.currentLedgerWriteError.updateFailed",
});
