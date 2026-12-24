import { createRoute, OpenAPIHono } from "@hono/zod-openapi";

import type { AppEnv } from "internal/appEnv";
import {
  archiveMerchantHandler,
  batchArchiveMerchantsHandler,
  createMerchantHandler,
  listMerchantOptionsHandler,
  listMerchantsHandler,
  updateMerchantHandler,
} from "internal/merchant/controller/merchantController";
import {
  batchArchiveMerchantsRequestSchema,
  createMerchantRequestSchema,
  errorResponseSchema,
  merchantLedgerParamsSchema,
  merchantListQuerySchema,
  merchantListResponseSchema,
  merchantOptionsResponseSchema,
  merchantParamsSchema,
  okResponseSchema,
  updateMerchantRequestSchema,
} from "internal/merchant/schema";
import {
  createOpenApiErrorResponses,
  standardMutationErrorStatuses,
} from "internal/shared/http/openApiErrorResponses";
import { sameOriginMiddleware } from "internal/shared/middleware/sameOriginMiddleware";
import { openApiTags } from "internal/shared/http/openApiTags";
import { batchArchiveSummarySchema } from "internal/shared/schema/batchIds";

const errorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  standardMutationErrorStatuses,
);

export const listMerchantsRoute = createRoute({
  tags: [openApiTags.merchant],
  summary: "商家列表",
  method: "get",
  path: "/{ledgerId}/merchants",
  request: {
    params: merchantLedgerParamsSchema,
    query: merchantListQuerySchema,
  },
  responses: {
    200: {
      content: { "application/json": { schema: merchantListResponseSchema } },
      description: "读取成功",
    },
    ...errorResponses,
  },
});

export const listMerchantOptionsRoute = createRoute({
  tags: [openApiTags.merchant],
  summary: "商家候选（记账用）",
  method: "get",
  path: "/{ledgerId}/merchants/options",
  request: { params: merchantLedgerParamsSchema },
  responses: {
    200: {
      content: {
        "application/json": { schema: merchantOptionsResponseSchema },
      },
      description: "读取成功",
    },
    ...errorResponses,
  },
});

export const createMerchantRoute = createRoute({
  tags: [openApiTags.merchant],
  summary: "新增商家",
  method: "post",
  path: "/{ledgerId}/merchants",
  request: {
    params: merchantLedgerParamsSchema,
    body: {
      content: { "application/json": { schema: createMerchantRequestSchema } },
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

export const updateMerchantRoute = createRoute({
  tags: [openApiTags.merchant],
  summary: "修改商家",
  method: "patch",
  path: "/{ledgerId}/merchants/{merchantId}",
  request: {
    params: merchantParamsSchema,
    body: {
      content: { "application/json": { schema: updateMerchantRequestSchema } },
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

export const archiveMerchantRoute = createRoute({
  tags: [openApiTags.merchant],
  summary: "删除（归档）商家",
  method: "delete",
  path: "/{ledgerId}/merchants/{merchantId}",
  request: { params: merchantParamsSchema },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "归档成功",
    },
    ...errorResponses,
  },
});

export const batchArchiveMerchantsRoute = createRoute({
  tags: [openApiTags.merchant],
  summary: "批量删除（归档）商家",
  description: "已经删除的商家跳过并计数。",
  method: "post",
  path: "/{ledgerId}/merchants/batch-delete",
  request: {
    params: merchantLedgerParamsSchema,
    body: {
      content: {
        "application/json": { schema: batchArchiveMerchantsRequestSchema },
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

export const merchantRouter = new OpenAPIHono<AppEnv>();

merchantRouter.use("*", sameOriginMiddleware);
merchantRouter.openapi(listMerchantsRoute, listMerchantsHandler);
merchantRouter.openapi(listMerchantOptionsRoute, listMerchantOptionsHandler);
merchantRouter.openapi(createMerchantRoute, createMerchantHandler);
merchantRouter.openapi(updateMerchantRoute, updateMerchantHandler);
merchantRouter.openapi(archiveMerchantRoute, archiveMerchantHandler);
merchantRouter.openapi(
  batchArchiveMerchantsRoute,
  batchArchiveMerchantsHandler,
);
