import type { z } from "@hono/zod-openapi";

import { revalidateRecurringMutation } from "internal/recurring/adapter/next/revalidate";
import {
  recurringErrorCodes,
  recurringErrorMessages,
} from "internal/recurring/errors";
import type {
  previewRecurringDatesRequestSchema,
  recurringEntryInputSchema,
  recurringEntryParamsSchema,
  recurringLedgerParamsSchema,
  skipRecurringOccurrenceRequestSchema,
} from "internal/recurring/schema";
import { NotFoundError } from "internal/shared/errors/appError";
import { requireAccessibleLedger } from "internal/shared/http/accessibleLedger";
import type { ControllerContext } from "internal/shared/http/controllerContext";

type LedgerParams = z.infer<typeof recurringLedgerParamsSchema>;
type EntryParams = z.infer<typeof recurringEntryParamsSchema>;
type EntryInput = z.infer<typeof recurringEntryInputSchema>;

async function getRecurringService(
  c: ControllerContext<{ param: LedgerParams }>,
) {
  const { currentLedger, userId } = await requireAccessibleLedger(
    c,
    c.req.valid("param").ledgerId,
  );
  return c.get("container").recurring.createService(currentLedger, userId);
}

export const listRecurringEntriesHandler = async (
  c: ControllerContext<{ param: LedgerParams }>,
) => {
  const service = await getRecurringService(c);
  return c.json({ entries: await service.listViews() }, 200);
};

export const getRecurringEntryHandler = async (
  c: ControllerContext<{ param: EntryParams }>,
) => {
  const service = await getRecurringService(c);
  const view = await service.getView(c.req.valid("param").entryId);
  if (!view) {
    throw new NotFoundError(
      recurringErrorCodes.notFound,
      recurringErrorMessages.notFound,
    );
  }
  return c.json(view, 200);
};

export const createRecurringEntryHandler = async (
  c: ControllerContext<{ json: EntryInput; param: LedgerParams }>,
) => {
  const service = await getRecurringService(c);
  const id = await service.create(c.req.valid("json"));
  revalidateRecurringMutation();
  return c.json({ id }, 201);
};

export const updateRecurringEntryHandler = async (
  c: ControllerContext<{ json: EntryInput; param: EntryParams }>,
) => {
  const service = await getRecurringService(c);
  await service.update(c.req.valid("param").entryId, c.req.valid("json"));
  revalidateRecurringMutation();
  return c.json({ ok: true as const }, 200);
};

export const deleteRecurringEntryHandler = async (
  c: ControllerContext<{ param: EntryParams }>,
) => {
  const service = await getRecurringService(c);
  await service.remove(c.req.valid("param").entryId);
  revalidateRecurringMutation();
  return c.json({ ok: true as const }, 200);
};

export const skipRecurringOccurrenceHandler = async (
  c: ControllerContext<{
    json: z.infer<typeof skipRecurringOccurrenceRequestSchema>;
    param: EntryParams;
  }>,
) => {
  const service = await getRecurringService(c);
  await service.skip(c.req.valid("param").entryId, c.req.valid("json").dueDate);
  revalidateRecurringMutation();
  return c.json({ ok: true as const }, 200);
};

export const previewRecurringDatesHandler = async (
  c: ControllerContext<{
    json: z.infer<typeof previewRecurringDatesRequestSchema>;
    param: LedgerParams;
  }>,
) => {
  const service = await getRecurringService(c);
  return c.json(
    { dates: service.previewDates(c.req.valid("json").schedule) },
    200,
  );
};
