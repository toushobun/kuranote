"use server";

import { z } from "zod";

import type {
  ActivityDayCount,
  ActivityLogPage,
  ActivityUndoResult,
} from "internal/activityLog";
import { revalidateActivityUndo } from "internal/activityLog/adapter/next/revalidate";
import {
  activityDayPattern,
  activityFilterTypes,
} from "internal/activityLog/entity/activityLog";
import { activityLogErrorMessages } from "internal/activityLog/errors";
import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createErrorState } from "internal/shared/adapter/next/actionState";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { AppError } from "internal/shared/errors/appError";
import type { ActionState } from "types/actions";

const loadDayCountsSchema = z.object({
  actorUserId: z.string().uuid().nullable(),
  targetType: z.enum(activityFilterTypes).nullable().optional(),
});

const loadPageSchema = z.object({
  actorUserId: z.string().uuid().nullable(),
  targetType: z.enum(activityFilterTypes).nullable().optional(),
  day: z.string().regex(activityDayPattern).nullable().optional(),
  before: z
    .object({
      createdAt: z.string().datetime({ offset: true }),
      id: z.string().uuid(),
    })
    .nullable(),
});

const activityIdSchema = z.string().uuid();

async function withActivityLogService<T extends object>(
  operation: string,
  fallbackMessage: string,
  run: (
    service: ReturnType<
      ReturnType<typeof createRequestContainer>["activityLog"]["createService"]
    >,
  ) => Promise<T>,
): Promise<T | ActionState> {
  const { currentLedger } = await requireCurrentUserAndLedger();
  try {
    const dependencies = await createServerRequestDependencies();
    return await run(
      createRequestContainer(dependencies).activityLog.createService(
        currentLedger.id,
      ),
    );
  } catch (error) {
    if (error instanceof AppError) return createErrorState(error.message);
    console.error(`[activityLog] ${operation} failed unexpectedly`, {
      errorName: error instanceof Error ? error.name : "unknown",
      ledgerId: currentLedger.id,
    });
    return createErrorState(fallbackMessage);
  }
}

/** 展开某一天、或在那一天里滚动到底时读取下一页。 */
export async function loadActivityLogPage(
  input: z.input<typeof loadPageSchema>,
): Promise<ActionState & { page?: ActivityLogPage }> {
  const parsed = loadPageSchema.safeParse(input);
  if (!parsed.success)
    return createErrorState(activityLogErrorMessages.loadFailed);
  return withActivityLogService(
    "load activity page",
    activityLogErrorMessages.loadFailed,
    async (service) => ({ page: await service.listActivities(parsed.data) }),
  );
}

/** 筛选或撤回后重新读取每天的条数（分组标题上的数字）。 */
export async function loadActivityLogDayCounts(
  input: z.input<typeof loadDayCountsSchema>,
): Promise<ActionState & { dayCounts?: ActivityDayCount[] }> {
  const parsed = loadDayCountsSchema.safeParse(input);
  if (!parsed.success)
    return createErrorState(activityLogErrorMessages.loadFailed);
  return withActivityLogService(
    "load activity day counts",
    activityLogErrorMessages.loadFailed,
    async (service) => ({
      dayCounts: await service.listDayCounts(parsed.data),
    }),
  );
}

/** 撤回一条操作；记录、余额、统计随之变化。 */
export async function undoLedgerActivity(
  activityId: string,
): Promise<ActionState & { result?: ActivityUndoResult }> {
  const parsed = activityIdSchema.safeParse(activityId);
  if (!parsed.success)
    return createErrorState(activityLogErrorMessages.notFound);
  const state = await withActivityLogService(
    "undo activity",
    activityLogErrorMessages.undoFailed,
    async (service) => ({ result: await service.undo(parsed.data) }),
  );
  if ("result" in state) revalidateActivityUndo();
  return state;
}
