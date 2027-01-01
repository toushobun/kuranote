import { translate } from "i18n/translate";
import type { MiddlewareHandler } from "hono";
import { matchedRoutes } from "hono/route";

import { apiTokenErrorCodes } from "internal/apiToken/errors";
import {
  findApiTokenRouteScope,
  readLedgerIdFromPath,
  toOpenApiPath,
  type ApiTokenRouteScope,
} from "internal/apiToken/util/apiTokenRouteScope";
import type { AppEnv } from "internal/appEnv";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";
import {
  AuthorizationError,
  ValidationError,
} from "internal/shared/errors/appError";

type ScopedContext = Parameters<MiddlewareHandler<AppEnv>>[0];

async function readRequestLedgerId(
  c: ScopedContext,
  scope: ApiTokenRouteScope,
): Promise<string | null> {
  switch (scope.ledgerFrom) {
    case "param":
      return readLedgerIdFromPath(scope.path, c.req.path);
    case "query":
      return c.req.query("ledgerId") ?? null;
    case "json": {
      let body: unknown;
      try {
        // Hono 会缓存解析结果，后面的 validator 直接复用。
        body = await c.req.json();
      } catch {
        throw new ValidationError(
          "validation_error",
          sharedErrorMessages.validationInvalid,
        );
      }
      const ledgerId =
        typeof body === "object" && body !== null && "ledgerId" in body
          ? body.ledgerId
          : null;
      return typeof ledgerId === "string" ? ledgerId : null;
    }
    case "none":
      return null;
  }
}

function forbid(key: "ledgerForbidden" | "readOnly" | "routeForbidden"): never {
  throw new AuthorizationError(
    apiTokenErrorCodes[key],
    translate(`apiToken.errors.${key}`),
  );
}

/**
 * API 令牌请求只能用白名单里的接口：只读令牌不能写，ledgerId 必须是令牌的账本。
 * 网页登录（Cookie）的请求不受影响。
 */
export const apiTokenScopeMiddleware: MiddlewareHandler<AppEnv> = async (
  c,
  next,
) => {
  const auth = c.get("requestDependencies").auth;
  const apiToken = auth.isAuthenticated ? auth.apiToken : undefined;
  if (!apiToken) {
    await next();
    return;
  }

  // use() 登记的中间件 method 是 ALL；第一个具体 method 的就是实际处理请求的路由。
  const handlerRoute = matchedRoutes(c).find((route) => route.method !== "ALL");
  if (!handlerRoute) {
    await next();
    return;
  }

  const scope = findApiTokenRouteScope(
    c.req.method,
    toOpenApiPath(handlerRoute.path),
  );
  if (!scope) forbid("routeForbidden");
  if (scope.write && !apiToken.canWrite) forbid("readOnly");
  if (scope.ledgerFrom !== "none") {
    const ledgerId = await readRequestLedgerId(c, scope);
    if (ledgerId !== apiToken.ledgerId) forbid("ledgerForbidden");
  }

  await next();
};
