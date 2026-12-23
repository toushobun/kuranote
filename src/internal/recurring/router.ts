import { createRoute, OpenAPIHono } from "@hono/zod-openapi";

import type { AppEnv } from "internal/appEnv";
import {
  createRecurringEntryHandler,
  deleteRecurringEntryHandler,
  getRecurringEntryHandler,
  listRecurringEntriesHandler,
  previewRecurringDatesHandler,
  skipRecurringOccurrenceHandler,
  updateRecurringEntryHandler,
} from "internal/recurring/controller/recurringEntryController";
import {
  createdRecurringEntryResponseSchema,
  errorResponseSchema,
  okResponseSchema,
  previewRecurringDatesRequestSchema,
  recurringDatesResponseSchema,
  recurringEntryInputSchema,
  recurringEntryListResponseSchema,
  recurringEntryParamsSchema,
  recurringEntryResponseSchema,
  recurringLedgerParamsSchema,
  skipRecurringOccurrenceRequestSchema,
} from "internal/recurring/schema";
import {
  createOpenApiErrorResponses,
  protectedReadErrorStatuses,
  standardMutationErrorStatuses,
} from "internal/shared/http/openApiErrorResponses";
import { openApiTags } from "internal/shared/http/openApiTags";
import { sameOriginMiddleware } from "internal/shared/middleware/sameOriginMiddleware";

const errorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  standardMutationErrorStatuses,
);
const readErrorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  protectedReadErrorStatuses,
);
const entryInputBody = {
  content: { "application/json": { schema: recurringEntryInputSchema } },
};

export const listRecurringEntriesRoute = createRoute({
  tags: [openApiTags.recurring],
  summary: "定期记账列表",
  description: "含下一次到期日与已到期未记的日期（pendingDates）。",
  method: "get",
  path: "/{ledgerId}/recurring-entries",
  request: { params: recurringLedgerParamsSchema },
  responses: {
    200: {
      content: {
        "application/json": { schema: recurringEntryListResponseSchema },
      },
      description: "读取成功",
    },
    ...readErrorResponses,
  },
});

export const getRecurringEntryRoute = createRoute({
  tags: [openApiTags.recurring],
  summary: "定期记账详情",
  method: "get",
  path: "/{ledgerId}/recurring-entries/{entryId}",
  request: { params: recurringEntryParamsSchema },
  responses: {
    200: {
      content: { "application/json": { schema: recurringEntryResponseSchema } },
      description: "读取成功",
    },
    ...readErrorResponses,
  },
});

export const createRecurringEntryRoute = createRoute({
  tags: [openApiTags.recurring],
  summary: "新增定期记账",
  method: "post",
  path: "/{ledgerId}/recurring-entries",
  request: { params: recurringLedgerParamsSchema, body: entryInputBody },
  responses: {
    201: {
      content: {
        "application/json": { schema: createdRecurringEntryResponseSchema },
      },
      description: "创建成功",
    },
    ...errorResponses,
  },
});

export const updateRecurringEntryRoute = createRoute({
  tags: [openApiTags.recurring],
  summary: "修改定期记账",
  method: "put",
  path: "/{ledgerId}/recurring-entries/{entryId}",
  request: { params: recurringEntryParamsSchema, body: entryInputBody },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "更新成功",
    },
    ...errorResponses,
  },
});

export const deleteRecurringEntryRoute = createRoute({
  tags: [openApiTags.recurring],
  summary: "删除定期记账",
  method: "delete",
  path: "/{ledgerId}/recurring-entries/{entryId}",
  request: { params: recurringEntryParamsSchema },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "删除成功",
    },
    ...errorResponses,
  },
});

export const skipRecurringOccurrenceRoute = createRoute({
  tags: [openApiTags.recurring],
  summary: "跳过某次到期",
  description: "这次不记；dueDate 取自 pendingDates。",
  method: "post",
  path: "/{ledgerId}/recurring-entries/{entryId}/skip",
  request: {
    params: recurringEntryParamsSchema,
    body: {
      content: {
        "application/json": { schema: skipRecurringOccurrenceRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "已跳过",
    },
    ...errorResponses,
  },
});

export const previewRecurringDatesRoute = createRoute({
  tags: [openApiTags.recurring],
  summary: "预览接下来的到期日",
  description: "按规则（含节假日顺延）算出之后几次的到期日，不保存。",
  method: "post",
  path: "/{ledgerId}/recurring-entries/preview-dates",
  request: {
    params: recurringLedgerParamsSchema,
    body: {
      content: {
        "application/json": { schema: previewRecurringDatesRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: recurringDatesResponseSchema } },
      description: "计算成功",
    },
    ...errorResponses,
  },
});

export const recurringRouter = new OpenAPIHono<AppEnv>();

recurringRouter.use("*", sameOriginMiddleware);
recurringRouter.openapi(listRecurringEntriesRoute, listRecurringEntriesHandler);
recurringRouter.openapi(createRecurringEntryRoute, createRecurringEntryHandler);
recurringRouter.openapi(
  previewRecurringDatesRoute,
  previewRecurringDatesHandler,
);
recurringRouter.openapi(getRecurringEntryRoute, getRecurringEntryHandler);
recurringRouter.openapi(updateRecurringEntryRoute, updateRecurringEntryHandler);
recurringRouter.openapi(deleteRecurringEntryRoute, deleteRecurringEntryHandler);
recurringRouter.openapi(
  skipRecurringOccurrenceRoute,
  skipRecurringOccurrenceHandler,
);
