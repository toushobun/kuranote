import { translate } from "i18n/translate";
import type {
  ApiTokenLifetime,
  ApiTokenSummary,
  CreatedApiToken,
} from "internal/apiToken/entity/apiToken";
import {
  apiTokenActiveLimit,
  apiTokenErrorCodes,
} from "internal/apiToken/errors";
import type { ApiTokenRepository } from "internal/apiToken/repository/apiTokenRepository";
import { generateApiTokenSecret } from "internal/apiToken/util/apiTokenSecret";
import { resolveApiTokenExpiresAt } from "internal/apiToken/util/apiTokenLifetime";
import type { CurrentLedger } from "internal/ledger";
import { ConflictError, NotFoundError } from "internal/shared/errors/appError";

export type CreateApiTokenInput = {
  canWrite: boolean;
  ledgerId: string;
  lifetime: ApiTokenLifetime;
  name: string;
};

export interface ApiTokenService {
  list(): Promise<ApiTokenSummary[]>;
  create(input: CreateApiTokenInput): Promise<CreatedApiToken>;
  revoke(tokenId: string): Promise<void>;
}

type ApiTokenServiceDependencies = {
  apiTokenRepository: ApiTokenRepository;
  currentLedgerService: {
    getAccessibleLedger(input: {
      ledgerId: string;
      userId: string;
    }): Promise<CurrentLedger>;
  };
  now?: () => Date;
  userId: string;
};

function isActive(token: ApiTokenSummary, now: Date): boolean {
  return (
    token.revokedAt === null &&
    (token.expiresAt === null || new Date(token.expiresAt) > now)
  );
}

export function createApiTokenService({
  apiTokenRepository,
  currentLedgerService,
  now = () => new Date(),
  userId,
}: ApiTokenServiceDependencies): ApiTokenService {
  return {
    list: () => apiTokenRepository.listByUser(userId),

    async create(input) {
      // 只能给自己有权访问的账本生成令牌（RLS 也会再拦一次）。
      await currentLedgerService.getAccessibleLedger({
        ledgerId: input.ledgerId,
        userId,
      });
      const current = now();
      const tokens = await apiTokenRepository.listByUser(userId);
      if (
        tokens.filter((token) => isActive(token, current)).length >=
        apiTokenActiveLimit
      ) {
        throw new ConflictError(
          apiTokenErrorCodes.activeLimitReached,
          translate("apiToken.errors.activeLimitReached", {
            limit: String(apiTokenActiveLimit),
          }),
        );
      }
      const secret = generateApiTokenSecret();
      const summary = await apiTokenRepository.insert({
        canWrite: input.canWrite,
        expiresAt: resolveApiTokenExpiresAt(input.lifetime, current),
        ledgerId: input.ledgerId,
        name: input.name.trim(),
        tokenHash: secret.hash,
        tokenPrefix: secret.displayPrefix,
        userId,
      });
      return { ...summary, token: secret.token };
    },

    async revoke(tokenId) {
      if (!(await apiTokenRepository.revoke(userId, tokenId))) {
        throw new NotFoundError(
          apiTokenErrorCodes.notFound,
          translate("apiToken.errors.notFound"),
        );
      }
    },
  };
}
