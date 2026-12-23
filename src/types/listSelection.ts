import type { BatchArchiveSummary } from "internal/shared/entity/batchArchive";
import type { ActionState } from "types/actions";

/** 商家、分类多选删除（#1327）的结果。 */
export type BatchArchiveActionState = ActionState & {
  summary?: BatchArchiveSummary;
};

export type BatchArchiveAction = (
  ids: string[],
) => Promise<BatchArchiveActionState>;

export type { BatchArchiveSummary };
