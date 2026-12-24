import type { MiddlewareHandler } from "hono";

import type { AppEnv } from "internal/appEnv";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import { isSameOriginRequest } from "internal/shared/middleware/sameOriginRequest";
import { AuthorizationError } from "internal/shared/errors/appError";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Cookie 认证的写请求需要同源校验，防止 CSRF。
 * GET / HEAD / OPTIONS 等安全方法不要求 Origin，避免正常读取被误判为 403。
 * 复用 PR #467 已建立的 isSameOriginRequest 判断逻辑。
 * API 令牌（#1402）请求不带 Cookie、只靠 Authorization 请求头认证，没有 CSRF 风险，不要求同源。
 */
export const sameOriginMiddleware: MiddlewareHandler<AppEnv> = async (
  c,
  next,
) => {
  if (
    !safeMethods.has(c.req.method) &&
    !isApiTokenRequest(c) &&
    !isSameOriginRequest(c.req.raw)
  ) {
    throw new AuthorizationError(
      "forbidden",
      sharedErrorMessages.originInvalid,
    );
  }

  await next();
};

function isApiTokenRequest(c: Parameters<MiddlewareHandler<AppEnv>>[0]) {
  const auth = c.get("requestDependencies")?.auth;
  return auth?.isAuthenticated === true && auth.apiToken !== undefined;
}
