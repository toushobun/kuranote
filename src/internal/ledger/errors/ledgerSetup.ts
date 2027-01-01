import type { LedgerSetupTemplate } from "internal/ledger/entity/ledgerSetupTemplate/ledgerSetupTemplate";
import type { LedgerSetupDraft } from "internal/ledger/schema/ledgerSetupDraft";
import { ConflictError } from "internal/shared/errors/appError";
import { translatedMessages } from "i18n/translatedMessages";

export const ledgerSetupErrorCodes = {
  hasMembers: "setup_has_members",
  hasTransactions: "setup_has_transactions",
  regionMismatch: "setup_region_mismatch",
  regionRequired: "setup_region_required",
  draftInvalid: "setup_draft_invalid",
  draftTooLarge: "setup_draft_too_large",
  inProgressExists: "setup_in_progress_exists",
  notFound: "setup_not_found",
  notInProgress: "setup_not_in_progress",
  payloadInvalid: "setup_payload_invalid",
  stepInvalid: "setup_step_invalid",
  templateOutdated: "setup_template_outdated",
  conflict: "setup_conflict",
} as const;

export type LedgerSetupErrorCode =
  (typeof ledgerSetupErrorCodes)[keyof typeof ledgerSetupErrorCodes];

export const ledgerSetupErrorMessages: Record<LedgerSetupErrorCode, string> =
  translatedMessages({
    [ledgerSetupErrorCodes.hasMembers]:
      "ledgerSetupErrors.ledgerSetupError.hasMembers",
    [ledgerSetupErrorCodes.hasTransactions]:
      "ledgerSetupErrors.ledgerSetupError.hasTransactions",
    [ledgerSetupErrorCodes.regionMismatch]:
      "ledgerSetupErrors.ledgerSetupError.regionMismatch",
    [ledgerSetupErrorCodes.regionRequired]:
      "ledgerSetupErrors.ledgerSetupError.regionRequired",
    [ledgerSetupErrorCodes.draftInvalid]:
      "ledgerSetupErrors.ledgerSetupError.draftInvalid",
    [ledgerSetupErrorCodes.draftTooLarge]:
      "ledgerSetupErrors.ledgerSetupError.draftTooLarge",
    [ledgerSetupErrorCodes.inProgressExists]:
      "ledgerSetupErrors.ledgerSetupError.inProgressExists",
    [ledgerSetupErrorCodes.notFound]:
      "ledgerSetupErrors.ledgerSetupError.notFound",
    [ledgerSetupErrorCodes.notInProgress]:
      "ledgerSetupErrors.ledgerSetupError.notInProgress",
    [ledgerSetupErrorCodes.payloadInvalid]:
      "ledgerSetupErrors.ledgerSetupError.payloadInvalid",
    [ledgerSetupErrorCodes.stepInvalid]:
      "ledgerSetupErrors.ledgerSetupError.stepInvalid",
    [ledgerSetupErrorCodes.conflict]:
      "ledgerSetupErrors.ledgerSetupError.conflict",
    [ledgerSetupErrorCodes.templateOutdated]:
      "ledgerSetupErrors.ledgerSetupError.templateOutdated",
  });

export class LedgerSetupTemplateOutdatedError extends ConflictError {
  constructor(
    readonly draft: LedgerSetupDraft,
    readonly template: LedgerSetupTemplate | null,
  ) {
    super(
      ledgerSetupErrorCodes.templateOutdated,
      ledgerSetupErrorMessages[ledgerSetupErrorCodes.templateOutdated],
    );
  }
}

/** 创建中账本与向导数据读取查询失败时的文案。 */
export const ledgerSetupLoadErrorMessages = translatedMessages({
  defaultCategoriesLoadFailed:
    "ledgerSetupErrors.ledgerSetupLoadError.defaultCategoriesLoadFailed",
  inviteMembersLoadFailed:
    "ledgerSetupErrors.ledgerSetupLoadError.inviteMembersLoadFailed",
  loadFailed: "ledgerSetupErrors.ledgerSetupLoadError.loadFailed",
});

/** 创建中账本写入查询失败时的文案。 */
export const ledgerSetupWriteErrorMessages = translatedMessages({
  abandonFailed: "ledgerSetupErrors.ledgerSetupWriteError.abandonFailed",
  completeFailed: "ledgerSetupErrors.ledgerSetupWriteError.completeFailed",
  draftSaveFailed: "ledgerSetupErrors.ledgerSetupWriteError.draftSaveFailed",
});
