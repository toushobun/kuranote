import { z } from "@hono/zod-openapi";

import {
  recurringDayRules,
  recurringDueActions,
  recurringFrequencies,
  recurringHolidayCountries,
  recurringHolidayShifts,
} from "internal/recurring/entity/recurringSchedule";
import type {
  RecurringEntryInput,
  RecurringTemplate,
} from "internal/recurring/entity/recurringEntry";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const amount = z.number().positive().finite();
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
          categoryId: z.uuid(),
          amount,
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

export const recurringEntryInputSchema = z.object({
  dueAction: z.enum(recurringDueActions),
  schedule: recurringScheduleSchema,
  template: recurringTemplateSchema,
}) satisfies z.ZodType<RecurringEntryInput>;
