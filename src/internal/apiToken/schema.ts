import { z } from "@hono/zod-openapi";

import { apiTokenLifetimes } from "internal/apiToken/entity/apiToken";
import {
  apiTokenErrorCodes,
  apiTokenNameMaxLength,
} from "internal/apiToken/errors";

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    status: z.number(),
  }),
});

export const apiTokenNameSchema = z
  .string()
  .trim()
  .min(1, apiTokenErrorCodes.nameInvalid)
  .max(apiTokenNameMaxLength, apiTokenErrorCodes.nameInvalid);

export const createApiTokenRequestSchema = z.object({
  canWrite: z.boolean().openapi({ description: "true = 可记账，false = 只读" }),
  ledgerId: z.string().uuid(),
  lifetime: z
    .enum(apiTokenLifetimes)
    .openapi({ description: "有效期：never 永久、30d 30 天、1y 1 年" }),
  name: apiTokenNameSchema,
});

export const apiTokenIdParamsSchema = z.object({
  tokenId: z.string().uuid(),
});

export const apiTokenSummarySchema = z.object({
  canWrite: z.boolean(),
  createdAt: z.string(),
  expiresAt: z.string().nullable(),
  id: z.string().uuid(),
  lastUsedAt: z.string().nullable(),
  ledgerId: z.string().uuid(),
  name: z.string(),
  revokedAt: z.string().nullable(),
  tokenPrefix: z.string(),
});

export const apiTokenListResponseSchema = z.object({
  tokens: z.array(apiTokenSummarySchema),
});

export const createdApiTokenResponseSchema = apiTokenSummarySchema.extend({
  token: z.string().openapi({ description: "令牌原文，只在生成时返回一次" }),
});

export const currentApiTokenResponseSchema = z.object({
  canWrite: z.boolean(),
  ledgerId: z.string().uuid(),
  ledgerName: z.string(),
});

export const okResponseSchema = z.object({ ok: z.literal(true) });
