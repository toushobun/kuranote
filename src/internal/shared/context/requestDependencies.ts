import {
  getAuthContext,
  type ApiTokenAccess,
  type AuthContext,
} from "internal/shared/auth/authContext";
import { signSupabaseAccessToken } from "internal/shared/auth/supabaseAccessToken";
import { createLogger, type Logger } from "internal/shared/logging/logger";
import {
  createAuthenticatedSupabaseClient,
  type AuthenticatedSupabaseClient,
} from "internal/shared/supabase/authenticatedClient";
import { createRequestId } from "internal/shared/context/requestId";
import { createAccessTokenSupabaseClient } from "internal/shared/supabase/accessTokenClient";

/**
 * 一次请求期间需要共享的、与框架无关的信息。
 * 不得把 ledgerId、transactionId 等具体业务参数塞进这里，
 * 这些参数应显式传给 Service。
 */
export type RequestDependencies = {
  requestId: string;
  auth: AuthContext;
  logger: Logger;
  supabase: AuthenticatedSupabaseClient;
};

/**
 * 与 Hono / Next.js 都无关的请求依赖工厂。
 * Hono middleware 和 Server Component 的 SSR 入口都调用它来创建
 * 同一形状的 RequestDependencies，因此两条路径可以复用完全相同的
 * Container / Service / Repository。
 */
export async function createRequestDependencies(
  options: { clientRequestId?: string } = {},
): Promise<RequestDependencies> {
  const requestId = createRequestId();
  const logger = createLogger(requestId);
  const supabase = await createAuthenticatedSupabaseClient(options);
  const auth = await getAuthContext(supabase);

  return { auth, logger, requestId, supabase };
}

/**
 * API 令牌（#1402）认证通过后的请求依赖：为令牌所属用户签发短期 JWT，
 * 后续 Container / Service / Repository 与网页登录完全相同，仍经 RLS 读写。
 */
export function createApiTokenRequestDependencies({
  apiToken,
  clientRequestId,
  logger,
  requestId,
  userId,
}: {
  apiToken: ApiTokenAccess;
  clientRequestId?: string;
  logger: Logger;
  requestId: string;
  userId: string;
}): RequestDependencies {
  const accessToken = signSupabaseAccessToken({
    extraClaims: { api_token_id: apiToken.tokenId },
    userId,
  });
  return {
    auth: { apiToken, email: null, isAuthenticated: true, userId },
    logger,
    requestId,
    supabase: createAccessTokenSupabaseClient({ accessToken, clientRequestId }),
  };
}
