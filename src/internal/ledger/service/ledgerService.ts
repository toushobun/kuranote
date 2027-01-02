import type {
  LedgerCreateDefaults,
  LedgerCreateDefaultsInput,
} from "internal/ledger/entity/ledgerCreateDefaults";
import { ledgerCurrencies } from "internal/ledger/entity/ledgerCurrency";
import {
  ledgerCreateErrorCodes,
  ledgerCreateErrorMessages,
  type LedgerCreateErrorCode,
} from "internal/ledger/errors/ledgerCreate";
import type {
  CreateLedgerInput,
  LedgerRepository,
} from "internal/ledger/repository/ledgerRepository";
import {
  AppError,
  AuthenticationError,
  AuthorizationError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import { translate } from "i18n/translate";

export type LedgerServiceDependencies = {
  ledgerRepository: LedgerRepository;
};

export type LedgerService = {
  create(input: CreateLedgerInput): Promise<void>;
  getMemberCounts(ledgerIds: string[]): Promise<Map<string, number>>;
  getCreateDefaults(
    input: LedgerCreateDefaultsInput,
  ): Promise<LedgerCreateDefaults>;
};

const validationErrorCodes = new Set<LedgerCreateErrorCode>([
  ledgerCreateErrorCodes.currencyInvalid,
  ledgerCreateErrorCodes.displayColorInvalid,
  ledgerCreateErrorCodes.displayNameRequired,
  ledgerCreateErrorCodes.displayNameTooLong,
  ledgerCreateErrorCodes.nameRequired,
  ledgerCreateErrorCodes.nameTooLong,
]);

/** 账本基本信息相关错误码转换为应用错误。创建中账本的向导 Service 共用。 */
export function toLedgerCreateAppError(code: LedgerCreateErrorCode): AppError {
  const message = ledgerCreateErrorMessages[code];

  if (code === ledgerCreateErrorCodes.authRequired) {
    return new AuthenticationError(code, message);
  }

  if (code === ledgerCreateErrorCodes.userInactive) {
    return new AuthorizationError(code, message);
  }

  if (code === ledgerCreateErrorCodes.createFailed) {
    return new RepositoryError(code, message);
  }

  if (validationErrorCodes.has(code)) {
    return new ValidationError(code, message);
  }

  return new RepositoryError(code, message);
}

/**
 * Ledger 创建与账本列表相关的 UseCase。资源级权限判断独立成立，
 * 不假设调用方一定经过 Router middleware。
 */
export function createLedgerService({
  ledgerRepository,
}: LedgerServiceDependencies): LedgerService {
  return {
    async create(input) {
      const result = await ledgerRepository.create(input);

      if (!result.ok) {
        throw toLedgerCreateAppError(result.code);
      }
    },

    getMemberCounts(ledgerIds) {
      return ledgerRepository.getMemberCounts(ledgerIds);
    },

    async getCreateDefaults({ email, inheritedCurrency, userId }) {
      const displayName = await ledgerRepository.getUserDisplayName(userId);
      const emailName = email.split("@")[0]?.trim();
      const baseCurrency =
        inheritedCurrency &&
        ledgerCurrencies.some((currency) => currency === inheritedCurrency)
          ? inheritedCurrency
          : "JPY";

      return {
        defaults: {
          baseCurrency,
          displayColor: "amber",
          displayName:
            displayName || emailName || translate("fallbackNames.unnamedUser"),
          ledgerName: translate("fallbackNames.defaultLedgerName"),
        },
      };
    },
  };
}
