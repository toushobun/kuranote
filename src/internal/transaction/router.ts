import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  attachmentSignedReadResponseSchema,
  attachmentUploadResponseSchema,
} from "config/transactionAttachmentResponses";

import type { AppEnv } from "internal/appEnv";
import {
  createOpenApiErrorResponses,
  protectedMutationErrorStatuses,
  protectedReadErrorStatuses,
} from "internal/shared/http/openApiErrorResponses";
import { sameOriginMiddleware } from "internal/shared/middleware/sameOriginMiddleware";
import {
  frequentMerchantsHandler,
  itemNoteCategoriesHandler,
  receiptAiRecognitionHandler,
  merchantEntrySuggestionsHandler,
  merchantRepeatPatternsHandler,
} from "internal/transaction/controller/merchantEntryController";
import {
  requestAttachmentUploadHandler,
  confirmAttachmentUploadHandler,
  deleteAttachmentDraftHandler,
  getRecordAttachmentsHandler,
} from "internal/transaction/controller/transactionAttachmentController";
import {
  createTransactionHandler,
  updateTransactionHandler,
  voidTransactionHandler,
} from "internal/transaction/controller/transactionController";
import {
  batchVoidTransactionsHandler,
  getSpendingRankingHandler,
  getSpendingSummaryHandler,
  getTransactionDetailHandler,
  listTransactionGroupItemsHandler,
  listTransactionGroupsHandler,
  searchTransactionGroupItemsHandler,
  searchTransactionGroupsHandler,
} from "internal/transaction/controller/transactionQueryController";
import {
  spendingRankingQuerySchema,
  spendingRankingResponseSchema,
  spendingSummaryQuerySchema,
  spendingSummaryResponseSchema,
  attachmentIdParamsSchema,
  transactionBatchVoidRequestSchema,
  transactionBatchVoidResponseSchema,
  transactionDetailResponseSchema,
  transactionGroupKeyParamsSchema,
  transactionGroupListQuerySchema,
  transactionGroupPageResponseSchema,
  transactionItemPageResponseSchema,
  transactionSearchMonthParamsSchema,
  transactionSearchQuerySchema,
  attachmentUploadRequestSchema,
  merchantEntrySuggestionsQuerySchema,
  merchantEntrySuggestionsSchema,
  merchantRepeatPatternsQuerySchema,
  merchantRepeatPatternsSchema,
  itemNoteCategoriesInputSchema,
  itemNoteCategoriesSchema,
  receiptAiRecognitionInputSchema,
  receiptAiRecognitionSchema,
  frequentMerchantsSchema,
  createTransactionRequestSchema,
  errorResponseSchema,
  createdTransactionResponseSchema,
  createTransactionHeadersSchema,
  okResponseSchema,
  transactionIdParamsSchema,
  transactionLedgerQuerySchema,
  updateTransactionRequestSchema,
} from "internal/transaction/schema";
import { openApiTags } from "internal/shared/http/openApiTags";

const errorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  protectedMutationErrorStatuses,
);

export const createTransactionRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "记一笔",
  description:
    "带 Idempotency-Key 时，同一个值只记一次；重发已记过的返回 200 与原记录 ID。",
  method: "post",
  path: "/",
  request: {
    headers: createTransactionHeadersSchema,
    body: {
      content: {
        "application/json": { schema: createTransactionRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: {
        "application/json": { schema: createdTransactionResponseSchema },
      },
      description: "这个 Idempotency-Key 已经记过，没有重复记账",
    },
    201: {
      content: {
        "application/json": { schema: createdTransactionResponseSchema },
      },
      description: "创建成功",
    },
    ...errorResponses,
  },
});

export const updateTransactionRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "修改记录",
  method: "patch",
  path: "/{transactionRecordId}",
  request: {
    params: transactionIdParamsSchema,
    body: {
      content: {
        "application/json": { schema: updateTransactionRequestSchema },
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

export const voidTransactionRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "删除记录",
  method: "delete",
  path: "/{transactionRecordId}",
  request: {
    params: transactionIdParamsSchema,
    query: transactionLedgerQuerySchema,
  },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "删除成功",
    },
    ...errorResponses,
  },
});

const readErrorResponses = createOpenApiErrorResponses(
  errorResponseSchema,
  protectedReadErrorStatuses,
);
export const frequentMerchantsRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "常用商家",
  method: "get",
  path: "/frequent-merchants",
  request: { query: transactionLedgerQuerySchema },
  responses: {
    200: {
      content: { "application/json": { schema: frequentMerchantsSchema } },
      description: "常用商家",
    },
    ...readErrorResponses,
  },
});
export const merchantEntrySuggestionsRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "按商家带出的记账建议",
  method: "get",
  path: "/merchant-entry-suggestions",
  request: { query: merchantEntrySuggestionsQuerySchema },
  responses: {
    200: {
      content: {
        "application/json": { schema: merchantEntrySuggestionsSchema },
      },
      description: "商家记账建议",
    },
    ...readErrorResponses,
  },
});
export const merchantRepeatPatternsRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "再记一笔：商家的历史订单与次数",
  description:
    "只看自己在这个商家亲手记的普通支出记录；明细的分类 + 备注组合相同算同一种订单，次数多的在前。用 latestRecordId 复制记录即可再记一笔。",
  method: "get",
  path: "/merchant-repeat-patterns",
  request: { query: merchantRepeatPatternsQuerySchema },
  responses: {
    200: {
      content: {
        "application/json": { schema: merchantRepeatPatternsSchema },
      },
      description: "订单种类",
    },
    ...readErrorResponses,
  },
});

export const itemNoteCategoriesRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "按商品名带出以前记过的分类",
  description:
    "拍照记账用：每个商品名（明细备注）取最近一笔记录里的分类，没记过的不返回。",
  method: "post",
  path: "/item-note-categories",
  request: {
    body: {
      content: {
        "application/json": { schema: itemNoteCategoriesInputSchema },
      },
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: itemNoteCategoriesSchema } },
      description: "商品名与分类",
    },
    ...errorResponses,
  },
});

export const receiptAiRecognitionRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "AI 识别小票照片",
  description:
    "拍照记账用（#1517）：照片交给 Gemini，返回店名、日期、合计、每件商品（中文备注、从传入分类里选的分类）、外税与支付方式。没配置 AI 或识别失败时返回 503，网页会退回本地识别。",
  method: "post",
  path: "/receipt-ai-recognitions",
  request: {
    body: {
      content: {
        "application/json": { schema: receiptAiRecognitionInputSchema },
      },
    },
  },
  responses: {
    200: {
      content: {
        "application/json": { schema: receiptAiRecognitionSchema },
      },
      description: "识别结果",
    },
    503: { description: "AI 识别没配置或失败" },
    ...errorResponses,
  },
});

/** #1120：签名上传、确认、撤销草稿及记录照片只读签名。 */
export const attachmentUploadRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "申请上传小票照片",
  method: "post",
  path: "/attachments/upload-requests",
  request: {
    body: {
      content: {
        "application/json": { schema: attachmentUploadRequestSchema },
      },
    },
  },
  responses: {
    201: {
      content: {
        "application/json": { schema: attachmentUploadResponseSchema },
      },
      description: "签发大图与缩略图上传 URL",
    },
    ...errorResponses,
  },
});

export const attachmentConfirmRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "确认照片上传完成",
  method: "post",
  path: "/attachments/{attachmentId}/confirm",
  request: {
    params: attachmentIdParamsSchema,
    body: {
      content: { "application/json": { schema: transactionLedgerQuerySchema } },
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "确认照片上传完成",
    },
    ...errorResponses,
  },
});

export const attachmentDraftDeleteRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "删除未保存的照片",
  method: "delete",
  path: "/attachments/{attachmentId}",
  request: {
    params: attachmentIdParamsSchema,
    query: transactionLedgerQuerySchema,
  },
  responses: {
    200: {
      content: { "application/json": { schema: okResponseSchema } },
      description: "取消未认领照片",
    },
    ...errorResponses,
  },
});

export const transactionAttachmentsRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "记录的照片",
  method: "get",
  path: "/{transactionRecordId}/attachments",
  request: {
    params: transactionIdParamsSchema,
    query: transactionLedgerQuerySchema,
  },
  responses: {
    200: {
      content: {
        "application/json": { schema: attachmentSignedReadResponseSchema },
      },
      description: "获取记录照片的短期签名 URL",
    },
    ...readErrorResponses,
  },
});

const transactionQueryResponse = <TSchema>(schema: TSchema) => ({
  200: {
    content: { "application/json": { schema } },
    description: "读取成功",
  },
  ...readErrorResponses,
});

export const listTransactionGroupsRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "明细分组列表（筛选）",
  description:
    "与明细页一致：按 groupBy 分组，返回各组笔数与收支合计；筛选条件同明细页「筛选」。nextOffset 不为空时用它继续读取。",
  method: "get",
  path: "/groups",
  request: { query: transactionGroupListQuerySchema },
  responses: transactionQueryResponse(transactionGroupPageResponseSchema),
});

export const listTransactionGroupItemsRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "某一组的明细",
  description:
    "groupKey 取自明细分组列表的 key；groupBy 与筛选条件要与读取分组时一致。",
  method: "get",
  path: "/groups/{groupKey}/items",
  request: {
    params: transactionGroupKeyParamsSchema,
    query: transactionGroupListQuerySchema,
  },
  responses: transactionQueryResponse(transactionItemPageResponseSchema),
});

export const spendingSummaryRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "商家 / 分类 / 账户消费汇总",
  description:
    "某个商家、大分类、小分类或账户的累计收支、笔数、最近一笔，以及 year 这一年每月的收支（不传 year 时为最近有记录的一年）。金额与明细分组合计同一口径（账本币种）。",
  method: "get",
  path: "/spending-summary",
  request: { query: spendingSummaryQuerySchema },
  responses: transactionQueryResponse(spendingSummaryResponseSchema),
});

export const spendingRankingRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "商家 / 分类 / 账户消费排行",
  description:
    "某个商家、大分类、小分类或账户名下，累计按小分类、按商家的收支（不含无商家的记录）。",
  method: "get",
  path: "/spending-ranking",
  request: { query: spendingRankingQuerySchema },
  responses: transactionQueryResponse(spendingRankingResponseSchema),
});

export const searchTransactionGroupsRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "搜索明细（按月份分组）",
  description:
    "与明细页搜索一致：匹配商家（含别名）、记录备注、任一明细的分类（含大分类）与明细备注、记录人、金额。",
  method: "get",
  path: "/search/groups",
  request: { query: transactionSearchQuerySchema },
  responses: transactionQueryResponse(transactionGroupPageResponseSchema),
});

export const searchTransactionGroupItemsRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "搜索结果某个月的明细",
  method: "get",
  path: "/search/groups/{monthKey}/items",
  request: {
    params: transactionSearchMonthParamsSchema,
    query: transactionSearchQuerySchema,
  },
  responses: transactionQueryResponse(transactionItemPageResponseSchema),
});

export const getTransactionDetailRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "记录详情",
  description: "返回修改记录时需要的当前内容，以及能否修改、删除。",
  method: "get",
  path: "/{transactionRecordId}",
  request: {
    params: transactionIdParamsSchema,
    query: transactionLedgerQuerySchema,
  },
  responses: transactionQueryResponse(transactionDetailResponseSchema),
});

export const batchVoidTransactionsRoute = createRoute({
  tags: [openApiTags.transaction],
  summary: "批量删除记录",
  description:
    "能删的照删；成员只能删自己记的记录，有退款 / 报销关联等删不了的按原因计数。",
  method: "post",
  path: "/batch-delete",
  request: {
    body: {
      content: {
        "application/json": { schema: transactionBatchVoidRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: {
        "application/json": { schema: transactionBatchVoidResponseSchema },
      },
      description: "处理完成",
    },
    ...errorResponses,
  },
});

export const transactionRouter = new OpenAPIHono<AppEnv>();

transactionRouter.use("*", sameOriginMiddleware);
// 固定路径先登记，避免被 /{transactionRecordId} 抢先匹配。
transactionRouter.openapi(
  listTransactionGroupsRoute,
  listTransactionGroupsHandler,
);
transactionRouter.openapi(
  listTransactionGroupItemsRoute,
  listTransactionGroupItemsHandler,
);
transactionRouter.openapi(
  searchTransactionGroupsRoute,
  searchTransactionGroupsHandler,
);
transactionRouter.openapi(
  searchTransactionGroupItemsRoute,
  searchTransactionGroupItemsHandler,
);
transactionRouter.openapi(
  batchVoidTransactionsRoute,
  batchVoidTransactionsHandler,
);
transactionRouter.openapi(createTransactionRoute, createTransactionHandler);
transactionRouter.openapi(updateTransactionRoute, updateTransactionHandler);
transactionRouter.openapi(voidTransactionRoute, voidTransactionHandler);
transactionRouter.openapi(
  attachmentUploadRoute,
  requestAttachmentUploadHandler,
);
transactionRouter.openapi(
  attachmentConfirmRoute,
  confirmAttachmentUploadHandler,
);
transactionRouter.openapi(
  attachmentDraftDeleteRoute,
  deleteAttachmentDraftHandler,
);
transactionRouter.openapi(
  transactionAttachmentsRoute,
  getRecordAttachmentsHandler,
);

transactionRouter.openapi(frequentMerchantsRoute, frequentMerchantsHandler);
transactionRouter.openapi(
  merchantEntrySuggestionsRoute,
  merchantEntrySuggestionsHandler,
);
transactionRouter.openapi(
  merchantRepeatPatternsRoute,
  merchantRepeatPatternsHandler,
);
transactionRouter.openapi(itemNoteCategoriesRoute, itemNoteCategoriesHandler);
transactionRouter.openapi(
  receiptAiRecognitionRoute,
  receiptAiRecognitionHandler,
);
transactionRouter.openapi(spendingSummaryRoute, getSpendingSummaryHandler);
transactionRouter.openapi(spendingRankingRoute, getSpendingRankingHandler);
// 放在最后：/{transactionRecordId} 会匹配任意单段路径。
transactionRouter.openapi(
  getTransactionDetailRoute,
  getTransactionDetailHandler,
);
