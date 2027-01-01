import { translate } from "i18n/translate";
import { apiTokenErrorCodes } from "internal/apiToken/errors";
import { createSupabaseApiTokenAuthRepository } from "internal/apiToken/repository/apiTokenAuthRepository";
import {
  createApiTokenAuthService,
  type ApiTokenAuthService,
} from "internal/apiToken/service/apiTokenAuthService";
import { isSupabaseAccessTokenSigningConfigured } from "internal/shared/auth/supabaseAccessToken";
import { AuthenticationError } from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";
import type { BearerTokenAuthenticator } from "internal/shared/middleware/requestContextMiddleware";

/**
 * Master Router 注入给 request context 的 Bearer 令牌认证。
 * 令牌无效、作废、过期，或服务器未配置签名密钥时一律 401。
 */
export function createApiTokenBearerAuthenticator({
  createAuthService = (logger: Logger) =>
    createApiTokenAuthService({
      apiTokenAuthRepository: createSupabaseApiTokenAuthRepository(logger),
    }),
  isSigningConfigured = () => isSupabaseAccessTokenSigningConfigured(),
}: {
  createAuthService?: (logger: Logger) => ApiTokenAuthService;
  isSigningConfigured?: () => boolean;
} = {}): BearerTokenAuthenticator {
  return async (token, logger) => {
    if (!isSigningConfigured()) {
      throw new AuthenticationError(
        apiTokenErrorCodes.notConfigured,
        translate("apiToken.errors.notConfigured"),
      );
    }
    const authenticated = await createAuthService(logger).authenticate(token);
    if (!authenticated) {
      throw new AuthenticationError(
        apiTokenErrorCodes.invalid,
        translate("apiToken.errors.invalid"),
      );
    }
    const { userId, ...apiToken } = authenticated;
    return { apiToken, userId };
  };
}
