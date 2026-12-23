import { z } from "@hono/zod-openapi";

import {
  invalid,
  type ValidationResult,
  valid,
} from "internal/shared/schema/formValidation";
import { isUuid } from "utils/formData";

/** 多选批量操作（#1327）一次最多处理的条数，与数据库 void_transactions 的上限一致。 */
export const batchMutationLimit = 500;

export const batchIdsSchema = z
  .array(z.string().refine(isUuid))
  .min(1)
  .max(batchMutationLimit);

/** 多选批量操作的 id 列表：1～500 个 UUID，去掉重复。 */
export function parseBatchIds<E extends string>(
  input: unknown,
  error: E,
): ValidationResult<string[], E> {
  const parsed = batchIdsSchema.safeParse(input);
  return parsed.success ? valid([...new Set(parsed.data)]) : invalid(error);
}

/** 商家、分类批量删除 API 的结果（与 BatchArchiveSummary 一致）。 */
export const batchArchiveSummarySchema = z.object({
  deletedCount: z.number().int(),
  skippedCount: z.number().int(),
});
