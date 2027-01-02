import { OpenAPIHono } from "@hono/zod-openapi";

import { apiTokenScopeMiddleware } from "internal/apiToken/middleware/apiTokenScopeMiddleware";
import { createApiTokenBearerAuthenticator } from "internal/apiToken/service/apiTokenBearer";
import { apiTokenRouteScopes } from "internal/apiToken/util/apiTokenRouteScope";
import type { AppEnv } from "internal/appEnv";
import { internalModules } from "internal/moduleRegistry";
import { mountApiDocs } from "internal/shared/http/apiDocs";
import {
  errorHandlingMiddleware,
  openApiValidationErrorHook,
} from "internal/shared/http/errorResponse";
import { createRequestContextMiddleware } from "internal/shared/middleware/requestContextMiddleware";
import { translate } from "i18n/translate";

/**
 * Master Router：挂载全局 middleware、统一异常处理、统一 404，
 * 并把每个业务模块的 Router 挂载到各自的 basePath 下。
 */
const apiBasePath = "/api";

export const apiRouter = new OpenAPIHono<AppEnv>({
  defaultHook: openApiValidationErrorHook,
}).basePath(apiBasePath);

apiRouter.use(
  "*",
  createRequestContextMiddleware({
    authenticateBearerToken: createApiTokenBearerAuthenticator(),
  }),
);
// API 令牌请求只能用白名单接口、只能操作令牌的账本（#1402）。
apiRouter.use("*", apiTokenScopeMiddleware);
apiRouter.onError(errorHandlingMiddleware);

apiRouter.notFound((c) =>
  c.json(
    {
      error: {
        code: "not_found",
        message: translate("sharedErrors.sharedError.notFound"),
        requestId: c.get("requestId"),
        status: 404,
      },
    },
    404,
  ),
);

for (const internalModule of internalModules) {
  apiRouter.route(internalModule.basePath, internalModule.router);
}

mountApiDocs(apiRouter, apiBasePath, { tokenRoutes: apiTokenRouteScopes });

export type ApiRouterType = typeof apiRouter;
