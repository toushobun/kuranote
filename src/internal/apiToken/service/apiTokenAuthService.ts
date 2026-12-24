import type { AuthenticatedApiToken } from "internal/apiToken/entity/apiToken";
import type { ApiTokenAuthRepository } from "internal/apiToken/repository/apiTokenAuthRepository";
import {
  hashApiToken,
  isApiTokenFormat,
} from "internal/apiToken/util/apiTokenSecret";

export interface ApiTokenAuthService {
  /** 令牌有效时返回令牌信息；格式不对、作废、过期或已不是账本成员时返回 null。 */
  authenticate(token: string): Promise<AuthenticatedApiToken | null>;
}

export function createApiTokenAuthService({
  apiTokenAuthRepository,
}: {
  apiTokenAuthRepository: ApiTokenAuthRepository;
}): ApiTokenAuthService {
  return {
    async authenticate(token) {
      if (!isApiTokenFormat(token)) return null;
      return apiTokenAuthRepository.authenticate(hashApiToken(token));
    },
  };
}
