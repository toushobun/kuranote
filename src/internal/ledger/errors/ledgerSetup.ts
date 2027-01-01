import type { LedgerSetupTemplate } from "internal/ledger/entity/ledgerSetupTemplate/ledgerSetupTemplate";
import type { LedgerSetupDraft } from "internal/ledger/schema/ledgerSetupDraft";
import { ConflictError } from "internal/shared/errors/appError";
import { translate } from "i18n/translate";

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

export const ledgerSetupErrorMessages: Record<LedgerSetupErrorCode, string> = {
  [ledgerSetupErrorCodes.hasMembers]: translate(
    "ledgerSetupErrors.ledgerSetupError.hasMembers",
  ),
  [ledgerSetupErrorCodes.hasTransactions]: translate(
    "ledgerSetupErrors.ledgerSetupError.hasTransactions",
  ),
  [ledgerSetupErrorCodes.regionMismatch]: translate(
    "ledgerSetupErrors.ledgerSetupError.regionMismatch",
  ),
  [ledgerSetupErrorCodes.regionRequired]: translate(
    "ledgerSetupErrors.ledgerSetupError.regionRequired",
  ),
  [ledgerSetupErrorCodes.draftInvalid]: translate(
    "ledgerSetupErrors.ledgerSetupError.draftInvalid",
  ),
  [ledgerSetupErrorCodes.draftTooLarge]: translate(
    "ledgerSetupErrors.ledgerSetupError.draftTooLarge",
  ),
  [ledgerSetupErrorCodes.inProgressExists]: translate(
    "ledgerSetupErrors.ledgerSetupError.inProgressExists",
  ),
  [ledgerSetupErrorCodes.notFound]: translate(
    "ledgerSetupErrors.ledgerSetupError.notFound",
  ),
  [ledgerSetupErrorCodes.notInProgress]: translate(
    "ledgerSetupErrors.ledgerSetupError.notInProgress",
  ),
  [ledgerSetupErrorCodes.payloadInvalid]: translate(
    "ledgerSetupErrors.ledgerSetupError.payloadInvalid",
  ),
  [ledgerSetupErrorCodes.stepInvalid]: translate(
    "ledgerSetupErrors.ledgerSetupError.stepInvalid",
  ),
  [ledgerSetupErrorCodes.conflict]: translate(
    "ledgerSetupErrors.ledgerSetupError.conflict",
  ),
  [ledgerSetupErrorCodes.templateOutdated]: translate(
    "ledgerSetupErrors.ledgerSetupError.templateOutdated",
  ),
};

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
export const ledgerSetupLoadErrorMessages = {
  defaultCategoriesLoadFailed: translate(
    "ledgerSetupErrors.ledgerSetupLoadError.defaultCategoriesLoadFailed",
  ),
  /** 第 6 步「邀请成员」读取待邀请成员与待接受邀请失败。 */
  inviteMembersLoadFailed: translate(
    "ledgerSetupErrors.ledgerSetupLoadError.inviteMembersLoadFailed",
  ),
  loadFailed: translate("ledgerSetupErrors.ledgerSetupLoadError.loadFailed"),
} as const;

/** 创建中账本写入查询失败时的文案。 */
export const ledgerSetupWriteErrorMessages = {
  abandonFailed: translate(
    "ledgerSetupErrors.ledgerSetupWriteError.abandonFailed",
  ),
  completeFailed: translate(
    "ledgerSetupErrors.ledgerSetupWriteError.completeFailed",
  ),
  draftSaveFailed: translate(
    "ledgerSetupErrors.ledgerSetupWriteError.draftSaveFailed",
  ),
} as const;
