import type { MiddlewareHandler } from "hono";
import { z } from "zod";

import type { AppEnv } from "internal/appEnv";
import { createRequestContainer } from "internal/container";
import type { ApiTokenAccess } from "internal/shared/auth/authContext";
import {
  createApiTokenRequestDependencies,
  createRequestDependencies,
  type RequestDependencies,
} from "internal/shared/context/requestDependencies";
import { createRequestId } from "internal/shared/context/requestId";
import { createLogger, type Logger } from "internal/shared/logging/logger";

/**
 * 校验 Authorization: Bearer 里的 API 令牌（#1402）。令牌无效时直接抛出认证错误，
 * 不退回 Cookie 登录；由 API 令牌模块实现并在 Master Router 注入。
 */
export type BearerTokenAuthenticator = (
  token: string,
  logger: Logger,
) => Promise<{ apiToken: ApiTokenAccess; userId: string }>;

/** 外部程序重发同一次记账时带同一个值，服务端只写入一次。 */
export const idempotencyKeyHeader = "idempotency-key";

const bearerPattern = /^Bearer\s+(\S+)\s*$/i;

export function readBearerToken(
  authorization: string | undefined,
): string | null {
  return authorization?.match(bearerPattern)?.[1] ?? null;
}

function readIdempotencyKey(value: string | undefined): string | undefined {
  return z.string().uuid().safeParse(value).success ? value : undefined;
}

/**
 * 从 Request 创建 RequestDependencies，组装 Request Container，
 * 写入 Hono Context 供 Controller 使用。
 *
 * 带 Bearer 令牌的请求只按令牌认证（不读 Cookie），其余请求按网页登录 Cookie 认证。
 *
 * 注意：这里直接调用 createRequestDependencies()，不使用
 * React.cache() 包装的 SSR 专用入口——那个入口只用于 Server Component
 * 渲染路径。
 */
export function createRequestContextMiddleware({
  authenticateBearerToken,
}: {
  authenticateBearerToken: BearerTokenAuthenticator;
}): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const bearerToken = readBearerToken(c.req.header("authorization"));
    const clientRequestId = readIdempotencyKey(
      c.req.header(idempotencyKeyHeader),
    );
    let dependencies: RequestDependencies;
    if (bearerToken === null) {
      dependencies = await createRequestDependencies({ clientRequestId });
    } else {
      const requestId = createRequestId();
      const logger = createLogger(requestId);
      c.set("requestId", requestId);
      c.header("X-Request-Id", requestId);
      const { apiToken, userId } = await authenticateBearerToken(
        bearerToken,
        logger,
      );
      dependencies = createApiTokenRequestDependencies({
        apiToken,
        clientRequestId,
        logger,
        requestId,
        userId,
      });
    }
    const container = createRequestContainer(dependencies);

    c.set("requestId", dependencies.requestId);
    c.set("requestDependencies", dependencies);
    c.set("container", container);
    c.header("X-Request-Id", dependencies.requestId);

    await next();
  };
}
