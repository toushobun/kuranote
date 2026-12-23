import type {
  ActivityLogCursor,
  ActivityLogPage,
  ActivityFilterType,
  ActivityUndoResult,
} from "internal/activityLog";

import type { ActionState } from "./actions";

export type LoadActivityLogPageAction = (input: {
  actorUserId: string | null;
  before: ActivityLogCursor | null;
  targetType?: ActivityFilterType | null;
}) => Promise<ActionState & { page?: ActivityLogPage }>;

export type UndoLedgerActivityAction = (
  activityId: string,
) => Promise<ActionState & { result?: ActivityUndoResult }>;
