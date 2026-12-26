import type {
  ActivityDayCount,
  ActivityLogCursor,
  ActivityLogPage,
  ActivityFilterType,
  ActivityUndoResult,
} from "internal/activityLog";

import type { ActionState } from "./actions";

export type LoadActivityLogPageAction = (input: {
  actorUserId: string | null;
  before: ActivityLogCursor | null;
  day?: string | null;
  targetType?: ActivityFilterType | null;
}) => Promise<ActionState & { page?: ActivityLogPage }>;

export type LoadActivityLogDayCountsAction = (input: {
  actorUserId: string | null;
  targetType?: ActivityFilterType | null;
}) => Promise<ActionState & { dayCounts?: ActivityDayCount[] }>;

export type UndoLedgerActivityAction = (
  activityId: string,
) => Promise<ActionState & { result?: ActivityUndoResult }>;
