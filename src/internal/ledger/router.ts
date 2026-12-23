import { createRoute, OpenAPIHono } from "@hono/zod-openapi";

import type { AppEnv } from "internal/appEnv";
import {
  createLedgerHandler,
  listAccessibleLedgersHandler,
  createLedgerInviteHandler,
  listPendingLedgerInvitesHandler,
  revokeLedgerInviteHandler,
  switchCurrentLedgerHandler,
  updateLedgerSettingsHandler,
} from "internal/ledger/controller/ledgerController";
import {
  accessibleLedgersResponseSchema,
  createLedgerInviteRequestSchema,
  createLedgerRequestSchema,
  createdLedgerInviteResponseSchema,
  errorResponseSchema,
  ledgerIdParamsSchema,
  ledgerInviteParamsSchema,
  okResponseSchema,
  pendingLedgerInvitesResponseSchema,
  switchCurrentLedgerRequestSchema,
  updateLedgerSettingsRequestSchema,
} from "internal/ledger/schema";
import {
  createOpenApiErrorResponses,
  protectedReadErrorStatuses,
  standardMutationErrorStatuses,
} from "internal/shared/http/openApiErrorResponses";
import { sameOriginMiddleware } from "internal/shared/middleware/sameOriginMiddleware";
import { openApiTags } from "internal/shared/http/openApiTags";

const errorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  standardMutationErrorStatuses,
);
const readErrorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  protectedReadErrorStatuses,
);

export const listAccessibleLedgersRoute = createRoute({
  tags: [openApiTags.ledger],
  summary: "我的账本列表",
  description: "返回可用账本与当前账本 ID；其他接口的 ledgerId 从这里取得。",
  method: "get",
  path: "/",
  responses: {
    200: {
      content: {
        "application/json": { schema: accessibleLedgersResponseSchema },
      },
      description: "读取成功",
    },
    ...readErrorResponses,
  },
});

export const createLedgerRoute = createRoute({
  tags: [openApiTags.ledger],
  summary: "新建账本",
  method: "post",
  path: "/",
  request: {
    body: {
      content: { "application/json": { schema: createLedgerRequestSchema } },
    },
  },
  responses: {
    201: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "创建成功",
    },
    ...errorResponses,
  },
});

export const switchCurrentLedgerRoute = createRoute({
  tags: [openApiTags.ledger],
  summary: "切换当前账本",
  method: "post",
  path: "/current",
  request: {
    body: {
      content: {
        "application/json": { schema: switchCurrentLedgerRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "切换成功",
    },
    ...errorResponses,
  },
});

export const updateLedgerSettingsRoute = createRoute({
  tags: [openApiTags.ledger],
  summary: "修改账本或成员设置",
  method: "patch",
  path: "/{ledgerId}/settings",
  request: {
    params: ledgerIdParamsSchema,
    body: {
      content: {
        "application/json": { schema: updateLedgerSettingsRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "更新成功",
    },
    ...errorResponses,
  },
});

export const createLedgerInviteRoute = createRoute({
  tags: [openApiTags.ledger],
  summary: "生成邀请链接",
  method: "post",
  path: "/{ledgerId}/invites",
  request: {
    params: ledgerIdParamsSchema,
    body: {
      content: {
        "application/json": { schema: createLedgerInviteRequestSchema },
      },
    },
  },
  responses: {
    201: {
      content: {
        "application/json": { schema: createdLedgerInviteResponseSchema },
      },
      description: "创建成功",
    },
    ...errorResponses,
  },
});

export const revokeLedgerInviteRoute = createRoute({
  tags: [openApiTags.ledger],
  summary: "撤销邀请链接",
  method: "delete",
  path: "/{ledgerId}/invites/{inviteId}",
  request: { params: ledgerInviteParamsSchema },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "撤销成功",
    },
    ...errorResponses,
  },
});

export const listPendingLedgerInvitesRoute = createRoute({
  tags: [openApiTags.ledger],
  summary: "未使用的邀请链接",
  method: "get",
  path: "/{ledgerId}/invites",
  request: { params: ledgerIdParamsSchema },
  responses: {
    200: {
      content: {
        "application/json": { schema: pendingLedgerInvitesResponseSchema },
      },
      description: "读取成功",
    },
    ...errorResponses,
  },
});

export const ledgerRouter = new OpenAPIHono<AppEnv>();

ledgerRouter.use("*", sameOriginMiddleware);
ledgerRouter.openapi(listAccessibleLedgersRoute, listAccessibleLedgersHandler);
ledgerRouter.openapi(createLedgerRoute, createLedgerHandler);
ledgerRouter.openapi(switchCurrentLedgerRoute, switchCurrentLedgerHandler);
ledgerRouter.openapi(updateLedgerSettingsRoute, updateLedgerSettingsHandler);
ledgerRouter.openapi(createLedgerInviteRoute, createLedgerInviteHandler);
ledgerRouter.openapi(revokeLedgerInviteRoute, revokeLedgerInviteHandler);
ledgerRouter.openapi(
  listPendingLedgerInvitesRoute,
  listPendingLedgerInvitesHandler,
);
