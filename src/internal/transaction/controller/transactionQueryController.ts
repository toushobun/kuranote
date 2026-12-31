import type { z } from "@hono/zod-openapi";

import { requireAccessibleLedger } from "internal/shared/http/accessibleLedger";
import type { ControllerContext } from "internal/shared/http/controllerContext";
import { NotFoundError } from "internal/shared/errors/appError";
import { revalidateTransactionMutation } from "internal/transaction/adapter/next/revalidate";
import {
  transactionErrorCodes,
  transactionAccessErrorMessages,
} from "internal/transaction/errors";
import type {
  spendingRankingQuerySchema,
  spendingSummaryQuerySchema,
  transactionBatchVoidRequestSchema,
  transactionGroupKeyParamsSchema,
  transactionGroupListQuerySchema,
  transactionIdParamsSchema,
  transactionLedgerQuerySchema,
  transactionSearchMonthParamsSchema,
  transactionSearchQuerySchema,
} from "internal/transaction/schema";

type GroupListQuery = z.infer<typeof transactionGroupListQuerySchema>;
type SearchQuery = z.infer<typeof transactionSearchQuerySchema>;

function splitGroupListQuery({
  groupBy,
  ledgerId,
  offset,
  ...filters
}: GroupListQuery) {
  return { filters, groupBy, ledgerId, offset };
}

export const listTransactionGroupsHandler = async (
  c: ControllerContext<{ query: GroupListQuery }>,
) => {
  const { filters, groupBy, ledgerId, offset } = splitGroupListQuery(
    c.req.valid("query"),
  );
  const { currentLedger } = await requireAccessibleLedger(c, ledgerId);
  const page = await c
    .get("container")
    .transaction.service.getGroupPage(currentLedger, groupBy, offset, filters);
  return c.json(page, 200);
};

export const listTransactionGroupItemsHandler = async (
  c: ControllerContext<{
    param: z.infer<typeof transactionGroupKeyParamsSchema>;
    query: GroupListQuery;
  }>,
) => {
  const { filters, groupBy, ledgerId, offset } = splitGroupListQuery(
    c.req.valid("query"),
  );
  const { currentLedger } = await requireAccessibleLedger(c, ledgerId);
  const page = await c
    .get("container")
    .transaction.service.getGroupItems(
      currentLedger,
      groupBy,
      c.req.valid("param").groupKey,
      offset,
      filters,
    );
  return c.json(page, 200);
};

export const getSpendingSummaryHandler = async (
  c: ControllerContext<{ query: z.infer<typeof spendingSummaryQuerySchema> }>,
) => {
  const { ledgerId, subjectId, subjectType, year } = c.req.valid("query");
  const { currentLedger } = await requireAccessibleLedger(c, ledgerId);
  const summary = await c
    .get("container")
    .transaction.service.getSpendingSummary(
      currentLedger,
      { id: subjectId, kind: subjectType },
      year,
    );
  return c.json(summary, 200);
};

export const getSpendingRankingHandler = async (
  c: ControllerContext<{ query: z.infer<typeof spendingRankingQuerySchema> }>,
) => {
  const { ledgerId, subjectId, subjectType } = c.req.valid("query");
  const { currentLedger } = await requireAccessibleLedger(c, ledgerId);
  const ranking = await c
    .get("container")
    .transaction.service.getSpendingRanking(currentLedger, {
      id: subjectId,
      kind: subjectType,
    });
  return c.json(ranking, 200);
};

export const searchTransactionGroupsHandler = async (
  c: ControllerContext<{ query: SearchQuery }>,
) => {
  const { ledgerId, offset, q } = c.req.valid("query");
  const { currentLedger } = await requireAccessibleLedger(c, ledgerId);
  const page = await c
    .get("container")
    .transaction.service.getSearchGroupPage(currentLedger, q, offset);
  return c.json(page, 200);
};

export const searchTransactionGroupItemsHandler = async (
  c: ControllerContext<{
    param: z.infer<typeof transactionSearchMonthParamsSchema>;
    query: SearchQuery;
  }>,
) => {
  const { ledgerId, offset, q } = c.req.valid("query");
  const { currentLedger } = await requireAccessibleLedger(c, ledgerId);
  const page = await c
    .get("container")
    .transaction.service.getSearchGroupItems(
      currentLedger,
      q,
      c.req.valid("param").monthKey,
      offset,
    );
  return c.json(page, 200);
};

export const getTransactionDetailHandler = async (
  c: ControllerContext<{
    param: z.infer<typeof transactionIdParamsSchema>;
    query: z.infer<typeof transactionLedgerQuerySchema>;
  }>,
) => {
  const { currentLedger } = await requireAccessibleLedger(
    c,
    c.req.valid("query").ledgerId,
  );
  const view = await c
    .get("container")
    .transaction.service.getEditView(
      currentLedger,
      c.req.valid("param").transactionRecordId,
    );
  if (!view) {
    throw new NotFoundError(
      transactionErrorCodes.recordNotFound,
      transactionAccessErrorMessages.recordNotFound,
    );
  }
  return c.json(
    {
      canDelete: view.canDelete,
      editRestriction: view.editRestriction,
      initialValues: view.initialValues,
      recordMeta: view.recordMeta,
    },
    200,
  );
};

export const batchVoidTransactionsHandler = async (
  c: ControllerContext<{
    json: z.infer<typeof transactionBatchVoidRequestSchema>;
  }>,
) => {
  const { ledgerId, transactionRecordIds } = c.req.valid("json");
  await requireAccessibleLedger(c, ledgerId);
  const summary = await c.get("container").transaction.service.voidMany({
    ledgerId,
    transactionRecordIds: [...new Set(transactionRecordIds)],
  });
  if (summary.deletedCount > 0) revalidateTransactionMutation();
  return c.json(summary, 200);
};
