import { createRoute, OpenAPIHono } from "@hono/zod-openapi";

import {
  createApiTokenHandler,
  getCurrentApiTokenHandler,
  listApiTokensHandler,
  revokeApiTokenHandler,
} from "internal/apiToken/controller/apiTokenController";
import {
  apiTokenIdParamsSchema,
  apiTokenListResponseSchema,
  createApiTokenRequestSchema,
  createdApiTokenResponseSchema,
  currentApiTokenResponseSchema,
  errorResponseSchema,
  okResponseSchema,
} from "internal/apiToken/schema";
import type { AppEnv } from "internal/appEnv";
import {
  createOpenApiErrorResponses,
  protectedMutationErrorStatuses,
  protectedReadErrorStatuses,
  standardMutationErrorStatuses,
} from "internal/shared/http/openApiErrorResponses";
import { openApiTags } from "internal/shared/http/openApiTags";
import { sameOriginMiddleware } from "internal/shared/middleware/sameOriginMiddleware";

const readErrorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  protectedReadErrorStatuses,
);
const mutationErrorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  protectedMutationErrorStatuses,
);

export const getCurrentApiTokenRoute = createRoute({
  tags: [openApiTags.apiToken],
  summary: "当前令牌的账本与权限",
  description: "只能用 API 令牌访问。先调用这个接口取得 ledgerId。",
  method: "get",
  path: "/current",
  responses: {
    200: {
      content: {
        "application/json": { schema: currentApiTokenResponseSchema },
      },
      description: "读取成功",
    },
    ...readErrorResponses,
  },
});

export const listApiTokensRoute = createRoute({
  tags: [openApiTags.apiToken],
  summary: "我的 API 令牌",
  description: "只能用网页登录访问。",
  method: "get",
  path: "/",
  responses: {
    200: {
      content: { "application/json": { schema: apiTokenListResponseSchema } },
      description: "读取成功",
    },
    ...readErrorResponses,
  },
});

export const createApiTokenRoute = createRoute({
  tags: [openApiTags.apiToken],
  summary: "生成 API 令牌",
  description: "只能用网页登录访问。令牌原文只在这次返回。",
  method: "post",
  path: "/",
  request: {
    body: {
      content: {
        "application/json": { schema: createApiTokenRequestSchema },
      },
    },
  },
  responses: {
    201: {
      content: {
        "application/json": { schema: createdApiTokenResponseSchema },
      },
      description: "生成成功",
    },
    ...createOpenApiErrorResponses(
      errorResponseSchema,
      standardMutationErrorStatuses,
    ),
  },
});

export const revokeApiTokenRoute = createRoute({
  tags: [openApiTags.apiToken],
  summary: "作废 API 令牌",
  description: "只能用网页登录访问。作废后立即失效。",
  method: "delete",
  path: "/{tokenId}",
  request: { params: apiTokenIdParamsSchema },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "作废成功",
    },
    ...mutationErrorResponses,
  },
});

export const apiTokenRouter = new OpenAPIHono<AppEnv>();

apiTokenRouter.use("*", sameOriginMiddleware);
// 固定路径先登记，避免被 /{tokenId} 抢先匹配。
apiTokenRouter.openapi(getCurrentApiTokenRoute, getCurrentApiTokenHandler);
apiTokenRouter.openapi(listApiTokensRoute, listApiTokensHandler);
apiTokenRouter.openapi(createApiTokenRoute, createApiTokenHandler);
apiTokenRouter.openapi(revokeApiTokenRoute, revokeApiTokenHandler);
