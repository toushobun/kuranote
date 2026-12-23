"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { routePaths } from "config/paths";
import { getRecurringService } from "internal/recurring/adapter/next/recurringServiceContext";
import { recurringErrorMessages } from "internal/recurring/errors";
import {
  recurringEntryInputSchema,
  recurringScheduleSchema,
} from "internal/recurring/schema";
import { createErrorState } from "internal/shared/adapter/next/actionState";
import { AppError } from "internal/shared/errors/appError";
import type { ActionState } from "types/actions";

const idSchema = z.string().uuid();
const dueDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

async function runRecurringAction(
  operation: string,
  fallbackMessage: string,
  run: (
    service: Awaited<ReturnType<typeof getRecurringService>>["service"],
  ) => Promise<void>,
): Promise<ActionState> {
  try {
    const { service } = await getRecurringService();
    await run(service);
  } catch (error) {
    if (error instanceof AppError) return createErrorState(error.message);
    console.error(`[recurring] ${operation} failed unexpectedly`, {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return createErrorState(fallbackMessage);
  }
  revalidatePath(routePaths.recurring);
  revalidatePath(routePaths.dashboard);
  return { success: "ok" };
}

/** 新增（id 为 null）或修改定期记账。 */
export async function saveRecurringEntry(
  id: string | null,
  input: unknown,
): Promise<ActionState> {
  const parsed = recurringEntryInputSchema.safeParse(input);
  if (
    !parsed.success &&
    parsed.error.issues.every((issue) => issue.path[0] === "dueAction")
  ) {
    return createErrorState(recurringErrorMessages.autoZeroTransfer);
  }
  if (!parsed.success || (id !== null && !idSchema.safeParse(id).success)) {
    return createErrorState(recurringErrorMessages.inputInvalid);
  }
  return runRecurringAction(
    "save",
    recurringErrorMessages.saveFailed,
    async (service) => {
      if (id === null) await service.create(parsed.data);
      else await service.update(id, parsed.data);
    },
  );
}

export async function deleteRecurringEntry(id: string): Promise<ActionState> {
  if (!idSchema.safeParse(id).success) {
    return createErrorState(recurringErrorMessages.notFound);
  }
  return runRecurringAction(
    "delete",
    recurringErrorMessages.deleteFailed,
    (service) => service.remove(id),
  );
}

/** 待记账「跳过」：这次不记。 */
export async function skipRecurringOccurrence(
  id: string,
  dueDate: string,
): Promise<ActionState> {
  if (
    !idSchema.safeParse(id).success ||
    !dueDateSchema.safeParse(dueDate).success
  ) {
    return createErrorState(recurringErrorMessages.notFound);
  }
  return runRecurringAction(
    "skip",
    recurringErrorMessages.occurrenceFailed,
    (service) => service.skip(id, dueDate),
  );
}

/** 新增页「接下来」：按当前规则算出之后几次的到期日（节假日数据在服务端）。 */
export async function previewRecurringDates(
  schedule: unknown,
): Promise<string[]> {
  const parsed = recurringScheduleSchema.safeParse(schedule);
  if (!parsed.success) return [];
  const { service } = await getRecurringService();
  return service.previewDates(parsed.data);
}
