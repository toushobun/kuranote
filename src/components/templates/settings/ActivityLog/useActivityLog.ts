"use client";

import { useCallback, useState } from "react";

import { activityLogMessages as m } from "config/activityLogMessages";
import type { ActivityLogPage, LedgerActivity } from "internal/activityLog";
import { useBackgroundTask } from "lib/react/useBackgroundTask";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import type {
  LoadActivityLogPageAction,
  UndoLedgerActivityAction,
} from "types/activityLog";
import {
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
  const [actorUserId, setActorUserId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, runTask] = useBackgroundTask();

  const reload = useCallback(
    async (nextActorUserId: string | null) => {
      const state = await loadPageAction({
        actorUserId: nextActorUserId,
        before: null,
      });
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

  const changeActor = useCallback(
    (nextActorUserId: string | null) => {
      setActorUserId(nextActorUserId);
      void runTask(() => reload(nextActorUserId));
    },
    [reload, runTask],
  );

  const loadMore = useCallback(() => {
    const before = page.nextCursor;
    if (!before) return;
    void runTask(async () => {
      const state = await loadPageAction({ actorUserId, before });
      if (state.page) {
        const loaded = state.page;
        setPage((current) => mergeActivityLogPages(current, loaded));
        setLoadError(null);
      } else {
        setLoadError(state.error ?? m.loadMoreFailed);
      }
    });
  }, [actorUserId, loadPageAction, page.nextCursor, runTask]);

  const undo = useCallback(
    async (activity: LedgerActivity) => {
      const view = getActivityUndoView(activity);
      if (view.kind !== "available") return;
      const batch = activity.targetCount > 1;
      const accepted = await confirm({
        action: async () => {
          const state = await undoAction(activity.id);
          if (!state.result) return state.error ?? m.loadMoreFailed;
          await reload(actorUserId);
          return null;
        },
        confirmLabel: batch
          ? m.confirm.confirmCount(view.undoableCount)
          : m.confirm.confirm,
        description:
          view.blockedCount > 0
            ? m.confirm.partial(view.blockedCount)
            : m.confirm.balanceChanges,
        pendingLabel: m.confirm.pending,
        title: m.confirm.title(getActivityUndoLabel(activity)),
      });
      if (accepted) setSelectedId(null);
    },
    [actorUserId, confirm, reload, undoAction],
  );

  const selected =
    page.activities.find((activity) => activity.id === selectedId) ?? null;

  return {
    actorUserId,
    changeActor,
    closeDetail: () => setSelectedId(null),
    loadError,
    loadMore,
    loading,
    openDetail: setSelectedId,
    page,
    selected,
    undo,
  };
}
