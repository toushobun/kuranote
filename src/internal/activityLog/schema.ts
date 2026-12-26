import { z } from "@hono/zod-openapi";

import {
  activityDayPattern,
  activityFilterTypes,
} from "internal/activityLog/entity/activityLog";

export const activityLedgerParamsSchema = z.object({
  ledgerId: z.string().uuid(),
});

export const activityParamsSchema = activityLedgerParamsSchema.extend({
  activityId: z.string().uuid(),
});

/** 翻页：把上一页 nextCursor 的 createdAt、id 原样传回。 */
export const activityListQuerySchema = z
  .object({
    actorUserId: z.string().uuid().optional(),
    beforeCreatedAt: z.string().datetime({ offset: true }).optional(),
    beforeId: z.string().uuid().optional(),
    day: z.string().regex(activityDayPattern).optional().openapi({
      description: "只读这一天（东京时间）",
      example: "2026-12-26",
    }),
    targetType: z.enum(activityFilterTypes).optional(),
  })
  .refine(
    (value) =>
      (value.beforeCreatedAt === undefined) === (value.beforeId === undefined),
    { path: ["beforeId"] },
  );

const cursorSchema = z.object({
  createdAt: z.string(),
  id: z.string().uuid(),
});

export const activityLogPageResponseSchema = z.object({
  activities: z.array(
    z.looseObject({
      actorUserId: z.string().uuid().nullable(),
      createdAt: z.string(),
      id: z.string().uuid(),
      targetCount: z.number().int(),
      targets: z.array(z.looseObject({})),
      undoOf: z.string().uuid().nullable(),
      undoneAt: z.string().nullable(),
    }),
  ),
  members: z.record(z.string(), z.looseObject({})),
  names: z.looseObject({}),
  nextCursor: cursorSchema.nullable(),
});

export const activityDayCountsQuerySchema = z.object({
  actorUserId: z.string().uuid().optional(),
  targetType: z.enum(activityFilterTypes).optional(),
});

export const activityDayCountsResponseSchema = z.object({
  dayCounts: z.array(z.object({ count: z.number().int(), day: z.string() })),
});

export const activityUndoResponseSchema = z.object({
  skipped: z.number().int(),
  undone: z.number().int(),
});

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    status: z.number().int(),
  }),
});
