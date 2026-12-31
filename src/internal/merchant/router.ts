import { createRoute, OpenAPIHono } from "@hono/zod-openapi";

import type { AppEnv } from "internal/appEnv";
import {
  archiveMerchantHandler,
  batchArchiveMerchantsHandler,
  createMerchantFromPresetHandler,
  createMerchantHandler,
  listMerchantOptionsHandler,
  matchMerchantPresetHandler,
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
  merchantPresetCreatedResponseSchema,
  merchantPresetMatchQuerySchema,
  merchantPresetMatchResponseSchema,
  merchantPresetParamsSchema,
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
  summary: "删除商家",
  method: "delete",
  path: "/{ledgerId}/merchants/{merchantId}",
  request: { params: merchantParamsSchema },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "删除成功",
    },
    ...errorResponses,
  },
});

export const batchArchiveMerchantsRoute = createRoute({
  tags: [openApiTags.merchant],
  summary: "批量删除商家",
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

export const matchMerchantPresetRoute = createRoute({
  tags: [openApiTags.merchant],
  summary: "检查商家名称（是否已存在、是否对上预设商家）",
  description:
    "exists：账本里已有正式名或别名相同（不区分大小写）的商家。不存在时，名称与预设商家的正式名或别名一致、且账本里还没有这家预设商家则在 preset 返回预设资料，否则 preset 为 null。",
  method: "get",
  path: "/{ledgerId}/merchant-presets/match",
  request: {
    params: merchantLedgerParamsSchema,
    query: merchantPresetMatchQuerySchema,
  },
  responses: {
    200: {
      content: {
        "application/json": { schema: merchantPresetMatchResponseSchema },
      },
      description: "读取成功",
    },
    ...errorResponses,
  },
});

export const createMerchantFromPresetRoute = createRoute({
  tags: [openApiTags.merchant],
  summary: "按预设新增商家",
  description:
    "带预设的图标、官网、别名与商家分类一起添加；账本里已有时返回错误。",
  method: "post",
  path: "/{ledgerId}/merchant-presets/{presetKey}",
  request: { params: merchantPresetParamsSchema },
  responses: {
    201: {
      content: {
        "application/json": { schema: merchantPresetCreatedResponseSchema },
      },
      description: "创建成功",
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
merchantRouter.openapi(matchMerchantPresetRoute, matchMerchantPresetHandler);
merchantRouter.openapi(
  createMerchantFromPresetRoute,
  createMerchantFromPresetHandler,
);
