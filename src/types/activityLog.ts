import type {
  ActivityLogCursor,
  ActivityLogPage,
  ActivityTargetType,
  ActivityUndoResult,
} from "internal/activityLog";

import type { ActionState } from "./actions";

export type LoadActivityLogPageAction = (input: {
  actorUserId: string | null;
  before: ActivityLogCursor | null;
  targetType?: ActivityTargetType | null;
}) => Promise<ActionState & { page?: ActivityLogPage }>;

export type UndoLedgerActivityAction = (
  activityId: string,
) => Promise<ActionState & { result?: ActivityUndoResult }>;
