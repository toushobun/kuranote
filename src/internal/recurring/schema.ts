import { z } from "@hono/zod-openapi";

import {
  recurringDayRules,
  recurringDueActions,
  recurringFrequencies,
  recurringHolidayCountries,
  recurringHolidayShifts,
} from "internal/recurring/entity/recurringSchedule";
import {
  isCompleteRecurringTemplate,
  recurringNameMaxLength,
  type RecurringEntryInput,
  type RecurringTemplate,
} from "internal/recurring/entity/recurringEntry";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const amount = z.number().nonnegative().finite();
const note = z.string().max(1000).nullable();

export const recurringScheduleSchema = z
  .object({
    frequency: z.enum(recurringFrequencies),
    dayRule: z.enum(recurringDayRules),
    dayOfMonth: z.number().int().min(1).max(31).nullable(),
    month: z.number().int().min(1).max(12).nullable(),
    weekday: z.number().int().min(0).max(6).nullable(),
    holidayShift: z.enum(recurringHolidayShifts),
    holidayCountry: z.enum(recurringHolidayCountries),
    startDate: isoDate,
    endDate: isoDate.nullable(),
  })
  .refine(
    (schedule) =>
      schedule.endDate === null || schedule.endDate >= schedule.startDate,
  )
  .refine((schedule) => {
    if (schedule.frequency === "weekly") {
      return schedule.dayRule === "fixed" && schedule.weekday !== null;
    }
    if (schedule.frequency === "yearly") {
      return (
        schedule.dayRule === "fixed" &&
        schedule.month !== null &&
        schedule.dayOfMonth !== null
      );
    }
    return schedule.dayRule !== "fixed" || schedule.dayOfMonth !== null;
  });

export const recurringTemplateSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.enum(["expense", "income"]),
    merchantId: z.uuid().nullable(),
    note,
    items: z
      .array(
        z.object({
          categoryId: z.uuid().nullable(),
          amount: amount.nullable(),
          specialStatus: z.enum(["pendingReimbursement"]).nullable(),
        }),
      )
      .min(1)
      .max(100),
    payments: z
      .array(
        z.object({
          accountId: z.uuid(),
          amount: z.string().nullable(),
        }),
      )
      .min(1)
      .max(20),
  }),
  z.object({
    type: z.literal("transfer"),
    accountId: z.uuid(),
    transferTargetAccountId: z.uuid(),
    transferAmount: amount,
    transferTargetAmount: amount.nullable(),
    transferFeeAmount: amount.nullable(),
    note,
  }),
]) satisfies z.ZodType<RecurringTemplate>;

export const recurringEntryInputSchema = z
  .object({
    name: z.string().trim().min(1).max(recurringNameMaxLength).nullable(),
    enabled: z.boolean(),
    dueAction: z.enum(recurringDueActions),
    autoTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    schedule: recurringScheduleSchema,
    template: recurringTemplateSchema,
  })
  // 内容没填完整（待输入、转账 0）只能「提醒我记账」时再填，不能自动记下。
  .refine(
    (input) =>
      input.dueAction !== "auto" || isCompleteRecurringTemplate(input.template),
    { path: ["dueAction"] },
  ) satisfies z.ZodType<RecurringEntryInput>;

// ---- 定期记账 API ----

export const recurringLedgerParamsSchema = z.object({
  ledgerId: z.string().uuid(),
});

export const recurringEntryParamsSchema = recurringLedgerParamsSchema.extend({
  entryId: z.string().uuid(),
});

export const skipRecurringOccurrenceRequestSchema = z.object({
  dueDate: isoDate,
});

export const previewRecurringDatesRequestSchema = z.object({
  schedule: recurringScheduleSchema,
});

const recurringEntryViewSchema = z.object({
  autoTime: z.string(),
  canEdit: z.boolean(),
  createdBy: z.string().uuid(),
  dueAction: z.enum(recurringDueActions),
  enabled: z.boolean(),
  generateFrom: isoDate,
  id: z.string().uuid(),
  name: z.string().nullable(),
  nextDueDate: isoDate.nullable(),
  pendingDates: z.array(isoDate),
  schedule: recurringScheduleSchema,
  template: recurringTemplateSchema,
});

export const recurringEntryListResponseSchema = z.object({
  entries: z.array(recurringEntryViewSchema),
});
export const recurringEntryResponseSchema = recurringEntryViewSchema;
export const createdRecurringEntryResponseSchema = z.object({
  id: z.string().uuid(),
});
export const recurringDatesResponseSchema = z.object({
  dates: z.array(isoDate),
});
export const okResponseSchema = z.object({ ok: z.literal(true) });
export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    status: z.number().int(),
  }),
});
