import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import { AuthenticationError } from "internal/shared/errors/appError";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";

/** 经 API 令牌（#1402）认证的请求：令牌只能操作这个账本，canWrite 为 false 时只读。 */
export type ApiTokenAccess = {
  canWrite: boolean;
  ledgerId: string;
  tokenId: string;
};

export type AuthContext =
  | {
      isAuthenticated: true;
      userId: string;
      email: string | null;
      apiToken?: ApiTokenAccess;
    }
  | { isAuthenticated: false; userId: null; email: null };

/**
 * 读取当前请求的登录状态。供多个业务模块复用的认证基础能力，
 * 不属于 auth 业务模块本身（登录 / 注册 / OTP 等）。
 */
export async function getAuthContext(
  supabase: AuthenticatedSupabaseClient,
): Promise<AuthContext> {
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (error || typeof claims?.sub !== "string" || !claims.sub) {
    return { email: null, isAuthenticated: false, userId: null };
  }

  return {
    email: typeof claims.email === "string" ? claims.email : null,
    isAuthenticated: true,
    userId: claims.sub,
  };
}

/**
 * Controller 和其他请求边界统一使用这一窄函数读取已认证用户 ID，
 * 避免各模块重复实现相同的登录状态判断。
 */
export function requireAuthenticatedUserId(auth: AuthContext): string {
  if (!auth.isAuthenticated) {
    throw new AuthenticationError(
      "auth_required",
      sharedErrorMessages.authRequired,
    );
  }

  return auth.userId;
}
