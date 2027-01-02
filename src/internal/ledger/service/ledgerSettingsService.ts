import type { LedgerDeletionImpact } from "internal/ledger/entity/ledgerDeletion";
import type { CurrentLedger } from "internal/ledger/entity/currentLedger";
import {
  ledgerSettingsErrorCodes,
  ledgerSettingsErrorMessages,
  type LedgerSettingsErrorCode,
} from "internal/ledger/errors/ledgerSettings";
import type { LedgerInviteRepository } from "internal/ledger/repository/ledgerInviteRepository";
import type {
  LedgerSettingsRepository,
  UpdateLedgerBaseSettingsInput,
  UpdateLedgerMemberSettingsInput,
} from "internal/ledger/repository/ledgerSettingsRepository";
import {
  AppError,
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  NotFoundError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  getStableFallbackThemeColorKey,
  isThemeColorKey,
  type ThemeColorKey,
} from "theme/themeColorTokens";
import type { LedgerSettingsView } from "internal/ledger/service/read/ledgerSettingsView";
import { translate } from "i18n/translate";

export type LedgerSettingsServiceDependencies = {
  ledgerInviteRepository: Pick<LedgerInviteRepository, "listPending">;
  ledgerSettingsRepository: LedgerSettingsRepository;
};

export type GetLedgerSettingsViewInput = {
  currentLedger: CurrentLedger;
  ledger: CurrentLedger;
  userId: string;
};

export type UpdateLedgerSettingsInput =
  | {
      intent: "ledger";
      ledgerId: string;
      settings: Omit<UpdateLedgerBaseSettingsInput, "updatedBy">;
      userId: string;
    }
  | {
      intent: "member";
      ledgerId: string;
      settings: Omit<UpdateLedgerMemberSettingsInput, "ledgerId">;
      userId: string;
    };

export type LedgerSettingsService = {
  getDeletionImpact(input: {
    ledgerId: string;
    userId: string;
  }): Promise<LedgerDeletionImpact>;
  deleteLedger(input: {
    ledgerId: string;
    userId: string;
    confirmationName: string;
  }): Promise<void>;

  getView(input: GetLedgerSettingsViewInput): Promise<LedgerSettingsView>;
  update(input: UpdateLedgerSettingsInput): Promise<void>;
};

function toAppError(code: LedgerSettingsErrorCode): AppError {
  const message = ledgerSettingsErrorMessages[code];

  switch (code) {
    case ledgerSettingsErrorCodes.authRequired:
      return new AuthenticationError(code, message);
    case ledgerSettingsErrorCodes.deleteForbidden:
    case ledgerSettingsErrorCodes.permissionDenied:
      return new AuthorizationError(code, message);
    case ledgerSettingsErrorCodes.ledgerInvalid:
    case ledgerSettingsErrorCodes.memberInvalid:
      return new NotFoundError(code, message);
    case ledgerSettingsErrorCodes.deleteNameMismatch:
    case ledgerSettingsErrorCodes.currencyInvalid:
    case ledgerSettingsErrorCodes.displayColorInvalid:
    case ledgerSettingsErrorCodes.displayNameRequired:
    case ledgerSettingsErrorCodes.displayNameTooLong:
    case ledgerSettingsErrorCodes.nameRequired:
    case ledgerSettingsErrorCodes.nameTooLong:
    case ledgerSettingsErrorCodes.roleInvalid:
      return new ValidationError(code, message);
    case ledgerSettingsErrorCodes.displayNamePlaceholderConflict:
    case ledgerSettingsErrorCodes.specialStatusHasActiveItems:
    case ledgerSettingsErrorCodes.multiAccountPaymentHasRecords:
    case ledgerSettingsErrorCodes.deleteNotCompleted:
    case ledgerSettingsErrorCodes.updateFailed:
      return new ConflictError(code, message);
    default:
      return new RepositoryError(code, message);
  }
}

function normalizeDisplayColor(
  color: string | null,
  fallbackSeed: string,
): ThemeColorKey {
  return color && isThemeColorKey(color)
    ? color
    : getStableFallbackThemeColorKey(fallbackSeed);
}

/**
 * Ledger 设置相关的 UseCase：账本基础信息、账本成员显示设置。
 * 资源级权限判断（是否 owner/admin、是否本人）独立成立，不依赖
 * Router middleware。
 */
export function createLedgerSettingsService({
  ledgerInviteRepository,
  ledgerSettingsRepository,
}: LedgerSettingsServiceDependencies): LedgerSettingsService {
  async function requireDeletionOwner(ledgerId: string, userId: string) {
    const target = await ledgerSettingsRepository.getDeletionTarget(ledgerId);
    if (!target) throw toAppError(ledgerSettingsErrorCodes.ledgerInvalid);
    const role = await ledgerSettingsRepository.getMemberRole(ledgerId, userId);
    if (role !== "owner" || target.ownerUserId !== userId)
      throw toAppError(ledgerSettingsErrorCodes.deleteForbidden);
    if (target.setupStatus !== "completed")
      throw toAppError(ledgerSettingsErrorCodes.deleteNotCompleted);
    return target;
  }
  return {
    async getDeletionImpact({ ledgerId, userId }) {
      await requireDeletionOwner(ledgerId, userId);
      const [impact, invites] = await Promise.all([
        ledgerSettingsRepository.getDeletionImpact(ledgerId, userId),
        ledgerInviteRepository.listPending(ledgerId),
      ]);
      if (!invites.ok)
        throw toAppError(ledgerSettingsErrorCodes.deleteImpactFailed);
      return { ...impact, pendingInviteCount: invites.invites.length };
    },
    async deleteLedger({ ledgerId, userId, confirmationName }) {
      const target = await requireDeletionOwner(ledgerId, userId);
      if (confirmationName !== target.name)
        throw toAppError(ledgerSettingsErrorCodes.deleteNameMismatch);
      const result = await ledgerSettingsRepository.deleteLedger(ledgerId);
      if (!result.ok) throw toAppError(result.code);
    },
    async getView({ currentLedger, ledger, userId }) {
      const members = await ledgerSettingsRepository.listActiveMembers(
        ledger.id,
      );
      const currentUserMember = members.find(
        (member) => member.userId === userId,
      );

      if (!currentUserMember) {
        throw toAppError(ledgerSettingsErrorCodes.permissionDenied);
      }

      const canEditLedger =
        currentUserMember.role === "owner" ||
        currentUserMember.role === "admin";

      return {
        canEditLedger,
        currentUser: {
          displayColor: normalizeDisplayColor(
            currentUserMember.displayColor,
            userId,
          ),
          displayName:
            currentUserMember.displayName ??
            translate("fallbackNames.unnamedUser"),
          userId,
        },
        ledger: {
          baseCurrency: ledger.baseCurrency,
          currentUserRole: ledger.currentUserRole,
          id: ledger.id,
          isCurrent: currentLedger.id === ledger.id,
          name: ledger.name,
          transactionItemSpecialStatusEnabled:
            ledger.transactionItemSpecialStatusEnabled ?? false,
          multiAccountPaymentEnabled:
            ledger.multiAccountPaymentEnabled ?? false,
        },
        members: members.map((member) => ({
          avatarUrl: member.avatarUrl,
          displayColor: normalizeDisplayColor(
            member.displayColor,
            member.userId,
          ),
          displayName:
            member.displayName ?? translate("fallbackNames.unnamedUser"),
          email: member.email,
          role: member.role,
          userId: member.userId,
        })),
      };
    },

    async update(input) {
      const role = await ledgerSettingsRepository.getMemberRole(
        input.ledgerId,
        input.userId,
      );

      if (!role) {
        throw toAppError(ledgerSettingsErrorCodes.ledgerInvalid);
      }

      const isLedgerActive = await ledgerSettingsRepository.isLedgerActive(
        input.ledgerId,
      );

      if (!isLedgerActive) {
        throw toAppError(ledgerSettingsErrorCodes.ledgerInvalid);
      }

      const canEditLedger = role === "owner" || role === "admin";

      if (input.intent === "ledger") {
        if (!canEditLedger) {
          throw toAppError(ledgerSettingsErrorCodes.permissionDenied);
        }

        const result = await ledgerSettingsRepository.updateLedgerBaseSettings(
          input.ledgerId,
          { ...input.settings, updatedBy: input.userId },
        );

        if (!result.ok) {
          throw toAppError(result.code);
        }

        return;
      }

      const isOwnMemberSettings = input.settings.userId === input.userId;

      if (!canEditLedger && !isOwnMemberSettings) {
        throw toAppError(ledgerSettingsErrorCodes.permissionDenied);
      }

      // 普通成员只能维护自己的昵称与个性色，不能借这条路径给自己提权。
      if (!canEditLedger && input.settings.role !== role) {
        throw toAppError(ledgerSettingsErrorCodes.permissionDenied);
      }

      const result = await ledgerSettingsRepository.updateMemberSettings({
        ...input.settings,
        ledgerId: input.ledgerId,
      });

      if (!result.ok) {
        throw toAppError(result.code);
      }
    },
  };
}
