"use client";

import { useCallback, useState } from "react";

import { activityLogMessages as m } from "config/activityLogMessages";
import type {
  ActivityLogPage,
  ActivityFilterType,
  LedgerActivity,
} from "internal/activityLog";

export type ActivityLogFilters = {
  actorUserId: string | null;
  targetType: ActivityFilterType | null;
};
import { useBackgroundTask } from "lib/react/useBackgroundTask";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import type {
  LoadActivityLogPageAction,
  UndoLedgerActivityAction,
} from "types/activityLog";
import {
  activityTouchesRecords,
  getActivityUndoLabel,
  getActivityUndoView,
} from "utils/activityLogDisplay";

/** 合并两页：成员与名称取并集，操作按顺序接在后面。 */
export function mergeActivityLogPages(
  current: ActivityLogPage,
  next: ActivityLogPage,
): ActivityLogPage {
  const known = new Set(current.activities.map((activity) => activity.id));
  return {
    activities: [
      ...current.activities,
      ...next.activities.filter((activity) => !known.has(activity.id)),
    ],
    members: { ...current.members, ...next.members },
    names: {
      accounts: { ...current.names.accounts, ...next.names.accounts },
      categories: { ...current.names.categories, ...next.names.categories },
      merchants: { ...current.names.merchants, ...next.names.merchants },
    },
    nextCursor: next.nextCursor,
  };
}

export function useActivityLog({
  initialPage,
  loadPageAction,
  undoAction,
}: {
  initialPage: ActivityLogPage;
  loadPageAction: LoadActivityLogPageAction;
  undoAction: UndoLedgerActivityAction;
}) {
  const confirm = useConfirmDialog();
  const [page, setPage] = useState(initialPage);
  const [filters, setFilters] = useState<ActivityLogFilters>({
    actorUserId: null,
    targetType: null,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [undoSucceeded, setUndoSucceeded] = useState(false);
  const [loading, runTask] = useBackgroundTask();

  const reload = useCallback(
    async (nextFilters: ActivityLogFilters) => {
      const state = await loadPageAction({ ...nextFilters, before: null });
      if (state.page) {
        // 成员列表保留全部，切换筛选后菜单里的人不会变少。
        const loaded = state.page;
        setPage((current) => ({
          ...loaded,
          members: { ...current.members, ...loaded.members },
        }));
        setLoadError(null);
      } else {
        setLoadError(state.error ?? m.loadMoreFailed);
      }
    },
    [loadPageAction],
  );

  const changeFilters = useCallback(
    (change: Partial<ActivityLogFilters>) => {
      const next = { ...filters, ...change };
      setFilters(next);
      void runTask(() => reload(next));
    },
    [filters, reload, runTask],
  );

  const loadMore = useCallback(() => {
    const before = page.nextCursor;
    if (!before) return;
    void runTask(async () => {
      const state = await loadPageAction({ ...filters, before });
      if (state.page) {
        const loaded = state.page;
        setPage((current) => mergeActivityLogPages(current, loaded));
        setLoadError(null);
      } else {
        setLoadError(state.error ?? m.loadMoreFailed);
      }
    });
  }, [filters, loadPageAction, page.nextCursor, runTask]);

  const undo = useCallback(
    async (activity: LedgerActivity) => {
      const view = getActivityUndoView(activity);
      if (view.kind !== "available") return;
      const batch = activity.targetCount > 1;
      const accepted = await confirm({
        action: async () => {
          const state = await undoAction(activity.id);
          if (!state.result) return state.error ?? m.loadMoreFailed;
          await reload(filters);
          return null;
        },
        confirmLabel: batch
          ? m.confirm.confirmCount(view.undoableCount)
          : m.confirm.confirm,
        description:
          view.blockedCount > 0
            ? m.confirm.partial(view.blockedCount)
            : activityTouchesRecords(activity)
              ? m.confirm.balanceChanges
              : undefined,
        pendingLabel: m.confirm.pending,
        title: m.confirm.title(getActivityUndoLabel(activity)),
      });
      if (!accepted) return;
      setSelectedId(null);
      setUndoSucceeded(true);
    },
    [confirm, filters, reload, undoAction],
  );

  const selected =
    page.activities.find((activity) => activity.id === selectedId) ?? null;

  return {
    changeFilters,
    filters,
    closeDetail: () => setSelectedId(null),
    closeUndoSuccess: () => setUndoSucceeded(false),
    loadError,
    loadMore,
    loading,
    openDetail: setSelectedId,
    page,
    selected,
    undo,
    undoSucceeded,
  };
}
