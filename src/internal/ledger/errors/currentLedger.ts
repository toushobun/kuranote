import { translate } from "i18n/translate";

export const currentLedgerErrorCodes = {
  ledgerInvalid: "ledger_invalid",
  updateFailed: "update_failed",
} as const;

export type CurrentLedgerErrorCode =
  (typeof currentLedgerErrorCodes)[keyof typeof currentLedgerErrorCodes];

export type CurrentLedgerValidationErrorCode =
  typeof currentLedgerErrorCodes.ledgerInvalid;

export const currentLedgerAccessErrorMessage = translate(
  "currentLedgerErrors.currentLedgerAccessErrorMessage",
);

export const currentLedgerErrorMessages: Record<
  CurrentLedgerErrorCode,
  string
> = {
  [currentLedgerErrorCodes.ledgerInvalid]: translate(
    "currentLedgerErrors.currentLedgerError.ledgerInvalid",
  ),
  [currentLedgerErrorCodes.updateFailed]: translate(
    "currentLedgerErrors.currentLedgerError.updateFailed",
  ),
};

/** 当前账本与账本列表读取查询失败时的文案。 */
export const currentLedgerLoadErrorMessages = {
  ledgerLoadFailed: translate(
    "currentLedgerErrors.currentLedgerLoadError.ledgerLoadFailed",
  ),
  memberCountLoadFailed: translate(
    "currentLedgerErrors.currentLedgerLoadError.memberCountLoadFailed",
  ),
  memberLoadFailed: translate(
    "currentLedgerErrors.currentLedgerLoadError.memberLoadFailed",
  ),
} as const;

/** 当前账本切换写入查询失败时的文案。 */
export const currentLedgerWriteErrorMessages = {
  updateFailed: translate(
    "currentLedgerErrors.currentLedgerWriteError.updateFailed",
  ),
} as const;
