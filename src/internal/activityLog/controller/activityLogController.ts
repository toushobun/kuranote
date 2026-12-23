import type { z } from "@hono/zod-openapi";

import { revalidateActivityUndo } from "internal/activityLog/adapter/next/revalidate";
import type {
  activityLedgerParamsSchema,
  activityListQuerySchema,
  activityParamsSchema,
} from "internal/activityLog/schema";
import { requireAccessibleLedger } from "internal/shared/http/accessibleLedger";
import type { ControllerContext } from "internal/shared/http/controllerContext";

async function getActivityLogService(
  c: ControllerContext<{ param: z.infer<typeof activityLedgerParamsSchema> }>,
) {
  const { ledgerId } = c.req.valid("param");
  await requireAccessibleLedger(c, ledgerId);
  return c.get("container").activityLog.createService(ledgerId);
}

export const listActivitiesHandler = async (
  c: ControllerContext<{
    param: z.infer<typeof activityLedgerParamsSchema>;
    query: z.infer<typeof activityListQuerySchema>;
  }>,
) => {
  const service = await getActivityLogService(c);
  const { actorUserId, beforeCreatedAt, beforeId, targetType } =
    c.req.valid("query");
  const page = await service.listActivities({
    actorUserId: actorUserId ?? null,
    before:
      beforeCreatedAt && beforeId
        ? { createdAt: beforeCreatedAt, id: beforeId }
        : null,
    targetType: targetType ?? null,
  });
  return c.json(page, 200);
};

export const undoActivityHandler = async (
  c: ControllerContext<{ param: z.infer<typeof activityParamsSchema> }>,
) => {
  const service = await getActivityLogService(c);
  const result = await service.undo(c.req.valid("param").activityId);
  revalidateActivityUndo();
  return c.json(result, 200);
};
