import { z } from "@hono/zod-openapi";

import { accountTypes } from "internal/account";

const uuidSchema = z.string().uuid();
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

export const statisticsLedgerParamsSchema = z.object({
  ledgerId: uuidSchema,
});

export const statisticsMonthQuerySchema = z.object({
  month: monthSchema.optional(),
});

const amountSummarySchema = z.object({
  balance: z.string(),
  currency: z.string(),
  expense: z.string(),
  income: z.string(),
});

const categoryItemSchema = z.object({
  amount: z.string(),
  categoryIconName: z.string().nullable().optional(),
  categoryName: z.string(),
  categoryType: z.enum(["expense", "income"]).optional(),
  parentCategoryName: z.string().nullable(),
});

const transactionListItemSchema = z.object({
  account_color: z.string().nullable().optional(),
  account_currency: z.string(),
  account_name: z.string(),
  account_type: z.enum(accountTypes).nullable().optional(),
  amount: z.string(),
  categoryItems: z.array(categoryItemSchema),
  created_at: z.string(),
  id: z.string(),
  merchant_icon_url: z.string().nullable(),
  merchant_name: z.string().nullable(),
  note: z.string().nullable(),
  recorder_color: z.string().nullable().optional(),
  recorder_name: z.string().nullable(),
  show_recorder: z.boolean().optional(),
  transaction_at: z.string(),
  type: z.enum(["expense", "income", "transfer", "balance_adjustment"]),
});

export const dashboardResponseSchema = z.object({
  accountSummaries: z.array(
    z.object({
      balance: z.union([z.number(), z.string()]),
      currency: z.string(),
      id: z.string(),
      name: z.string(),
      type: z.enum(accountTypes),
    }),
  ),
  hasLedger: z.boolean().optional(),
  monthLabel: z.string(),
  monthSummary: amountSummarySchema,
  recentTransactions: z.array(transactionListItemSchema),
});

const rankingItemSchema = z.object({
  amount: z.string(),
  iconName: z.string().nullable().optional(),
  iconUrl: z.string().nullable().optional(),
  id: z.string(),
  name: z.string(),
  parentName: z.string().nullable().optional(),
  transactionCount: z.number().int().nonnegative(),
});

const statisticsFlowSchema = z.object({
  categoryRanking: z.array(rankingItemSchema),
  dailyAmounts: z.array(z.string()),
  merchantRanking: z.array(rankingItemSchema),
  previousTotal: z.string(),
});

export const statisticsResponseSchema = z.object({
  elapsedDayCount: z.number().int().nonnegative(),
  expense: statisticsFlowSchema,
  income: statisticsFlowSchema,
  month: monthSchema,
  monthLabel: z.string(),
  nextMonth: monthSchema,
  previousMonth: monthSchema,
  summary: amountSummarySchema,
});

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    details: z.unknown().optional(),
    message: z.string(),
    requestId: z.string().optional(),
    status: z.number(),
  }),
});
