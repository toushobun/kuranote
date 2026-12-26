import { createRoute, OpenAPIHono } from "@hono/zod-openapi";

import {
  listActivityDayCountsHandler,
  listActivitiesHandler,
  undoActivityHandler,
} from "internal/activityLog/controller/activityLogController";
import {
  activityDayCountsQuerySchema,
  activityDayCountsResponseSchema,
  activityLedgerParamsSchema,
  activityListQuerySchema,
  activityLogPageResponseSchema,
  activityParamsSchema,
  activityUndoResponseSchema,
  errorResponseSchema,
} from "internal/activityLog/schema";
import type { AppEnv } from "internal/appEnv";
import {
  createOpenApiErrorResponses,
  protectedReadErrorStatuses,
  standardMutationErrorStatuses,
} from "internal/shared/http/openApiErrorResponses";
import { openApiTags } from "internal/shared/http/openApiTags";
import { sameOriginMiddleware } from "internal/shared/middleware/sameOriginMiddleware";

export const listActivitiesRoute = createRoute({
  tags: [openApiTags.activity],
  summary: "操作记录列表",
  description:
    "按时间倒序；nextCursor 不为空时，把它的 createdAt、id 作为 beforeCreatedAt、beforeId 读取下一页。传 day 时只读那一天（东京时间）。",
  method: "get",
  path: "/{ledgerId}/activities",
  request: {
    params: activityLedgerParamsSchema,
    query: activityListQuerySchema,
  },
  responses: {
    200: {
      content: {
        "application/json": { schema: activityLogPageResponseSchema },
      },
      description: "读取成功",
    },
    ...createOpenApiErrorResponses(
      errorResponseSchema,
      protectedReadErrorStatuses,
    ),
  },
});

export const listActivityDayCountsRoute = createRoute({
  tags: [openApiTags.activity],
  summary: "操作记录每天的条数",
  description:
    "按日期（东京时间）倒序，只含有操作的日子；筛选条件同操作记录列表。",
  method: "get",
  path: "/{ledgerId}/activities/day-counts",
  request: {
    params: activityLedgerParamsSchema,
    query: activityDayCountsQuerySchema,
  },
  responses: {
    200: {
      content: {
        "application/json": { schema: activityDayCountsResponseSchema },
      },
      description: "读取成功",
    },
    ...createOpenApiErrorResponses(
      errorResponseSchema,
      protectedReadErrorStatuses,
    ),
  },
});

export const undoActivityRoute = createRoute({
  tags: [openApiTags.activity],
  summary: "撤回一次操作",
  description: "之后又被修改、有退款 / 报销关联等不能撤回的对象跳过并计数。",
  method: "post",
  path: "/{ledgerId}/activities/{activityId}/undo",
  request: { params: activityParamsSchema },
  responses: {
    200: {
      content: { "application/json": { schema: activityUndoResponseSchema } },
      description: "撤回完成",
    },
    ...createOpenApiErrorResponses(
      errorResponseSchema,
      standardMutationErrorStatuses,
    ),
  },
});

export const activityLogRouter = new OpenAPIHono<AppEnv>();

activityLogRouter.use("*", sameOriginMiddleware);
activityLogRouter.openapi(
  listActivityDayCountsRoute,
  listActivityDayCountsHandler,
);
activityLogRouter.openapi(listActivitiesRoute, listActivitiesHandler);
activityLogRouter.openapi(undoActivityRoute, undoActivityHandler);
