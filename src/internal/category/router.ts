import { createRoute, OpenAPIHono } from "@hono/zod-openapi";

import type { AppEnv } from "internal/appEnv";
import {
  archiveCategoryHandler,
  batchArchiveCategoriesHandler,
  createCategoryHandler,
  listCategoriesHandler,
  reorderCategoriesHandler,
  updateCategoryHandler,
} from "internal/category/controller/categoryController";
import {
  activeCategoriesResponseSchema,
  batchArchiveCategoriesRequestSchema,
  categoryLedgerParamsSchema,
  categoryParamsSchema,
  createCategoryRequestSchema,
  errorResponseSchema,
  okResponseSchema,
  reorderCategoriesRequestSchema,
  updateCategoryRequestSchema,
} from "internal/category/schema";
import {
  createOpenApiErrorResponses,
  protectedReadErrorStatuses,
  standardMutationErrorStatuses,
} from "internal/shared/http/openApiErrorResponses";
import { sameOriginMiddleware } from "internal/shared/middleware/sameOriginMiddleware";
import { openApiTags } from "internal/shared/http/openApiTags";
import { batchArchiveSummarySchema } from "internal/shared/schema/batchIds";

const errorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  standardMutationErrorStatuses,
);

const readErrorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  protectedReadErrorStatuses,
);

export const listCategoriesRoute = createRoute({
  tags: [openApiTags.category],
  summary: "分类列表",
  description: "记账可选的分类（不含系统分类）；parent_id 为空的是大分类。",
  method: "get",
  path: "/{ledgerId}/categories",
  request: { params: categoryLedgerParamsSchema },
  responses: {
    200: {
      content: {
        "application/json": { schema: activeCategoriesResponseSchema },
      },
      description: "读取成功",
    },
    ...readErrorResponses,
  },
});

export const createCategoryRoute = createRoute({
  tags: [openApiTags.category],
  summary: "新增分类",
  method: "post",
  path: "/{ledgerId}/categories",
  request: {
    params: categoryLedgerParamsSchema,
    body: {
      content: {
        "application/json": { schema: createCategoryRequestSchema },
      },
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

export const updateCategoryRoute = createRoute({
  tags: [openApiTags.category],
  summary: "修改分类",
  method: "patch",
  path: "/{ledgerId}/categories/{categoryId}",
  request: {
    params: categoryParamsSchema,
    body: {
      content: {
        "application/json": { schema: updateCategoryRequestSchema },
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

export const archiveCategoryRoute = createRoute({
  tags: [openApiTags.category],
  summary: "删除（归档）分类",
  method: "delete",
  path: "/{ledgerId}/categories/{categoryId}",
  request: { params: categoryParamsSchema },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "归档成功",
    },
    ...errorResponses,
  },
});

export const reorderCategoriesRoute = createRoute({
  tags: [openApiTags.category],
  summary: "分类排序",
  method: "put",
  path: "/{ledgerId}/categories/order",
  request: {
    params: categoryLedgerParamsSchema,
    body: {
      content: {
        "application/json": { schema: reorderCategoriesRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "排序成功",
    },
    ...errorResponses,
  },
});

export const batchArchiveCategoriesRoute = createRoute({
  tags: [openApiTags.category],
  summary: "批量删除（归档）小分类",
  description: "大分类、系统分类和已经删除的分类跳过并计数。",
  method: "post",
  path: "/{ledgerId}/categories/batch-delete",
  request: {
    params: categoryLedgerParamsSchema,
    body: {
      content: {
        "application/json": { schema: batchArchiveCategoriesRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: batchArchiveSummarySchema } },
      description: "处理完成",
    },
    ...errorResponses,
  },
});

export const categoryRouter = new OpenAPIHono<AppEnv>();

categoryRouter.use("*", sameOriginMiddleware);
categoryRouter.openapi(listCategoriesRoute, listCategoriesHandler);
categoryRouter.openapi(createCategoryRoute, createCategoryHandler);
categoryRouter.openapi(updateCategoryRoute, updateCategoryHandler);
categoryRouter.openapi(archiveCategoryRoute, archiveCategoryHandler);
categoryRouter.openapi(reorderCategoriesRoute, reorderCategoriesHandler);
categoryRouter.openapi(
  batchArchiveCategoriesRoute,
  batchArchiveCategoriesHandler,
);
