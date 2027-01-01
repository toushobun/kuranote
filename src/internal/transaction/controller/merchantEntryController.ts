import type { z } from "@hono/zod-openapi";
import { requireAuthenticatedUserId } from "internal/shared/auth/authContext";
import type { ControllerContext } from "internal/shared/http/controllerContext";
import type {
  itemNoteCategoriesInputSchema,
  receiptAiRecognitionInputSchema,
  transactionLedgerQuerySchema,
  merchantEntrySuggestionsQuerySchema,
  merchantRepeatPatternsQuerySchema,
} from "internal/transaction/schema";

export async function frequentMerchantsHandler(
  c: ControllerContext<{ query: z.infer<typeof transactionLedgerQuerySchema> }>,
) {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  return c.json(
    await c
      .get("container")
      .transaction.merchantEntryQueryService.getFrequentMerchants(
        c.req.valid("query"),
      ),
    200,
  );
}

export async function merchantEntrySuggestionsHandler(
  c: ControllerContext<{
    query: z.infer<typeof merchantEntrySuggestionsQuerySchema>;
  }>,
) {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  return c.json(
    await c
      .get("container")
      .transaction.merchantEntryQueryService.getMerchantSuggestions(
        c.req.valid("query"),
      ),
    200,
  );
}

/** #1542：再记一笔。 */
export async function merchantRepeatPatternsHandler(
  c: ControllerContext<{
    query: z.infer<typeof merchantRepeatPatternsQuerySchema>;
  }>,
) {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  return c.json(
    await c
      .get("container")
      .transaction.merchantEntryQueryService.getMerchantRepeatPatterns(
        c.req.valid("query"),
      ),
    200,
  );
}

export async function itemNoteCategoriesHandler(
  c: ControllerContext<{
    json: z.infer<typeof itemNoteCategoriesInputSchema>;
  }>,
) {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  return c.json(
    await c
      .get("container")
      .transaction.merchantEntryQueryService.getItemNoteCategories(
        c.req.valid("json"),
      ),
    200,
  );
}

/** #1517：拍照记账 AI 识别。 */
export async function receiptAiRecognitionHandler(
  c: ControllerContext<{
    json: z.infer<typeof receiptAiRecognitionInputSchema>;
  }>,
) {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  return c.json(
    await c
      .get("container")
      .transaction.receiptAiService.recognize(c.req.valid("json")),
    200,
  );
}
