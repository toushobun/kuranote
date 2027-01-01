"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { translate } from "i18n/translate";
import type {
  ActivityDayCount,
  ActivityFilterType,
  ActivityLogCursor,
  ActivityLogNames,
  ActivityLogPage,
  ActivityMember,
  LedgerActivity,
} from "internal/activityLog";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import type {
  LoadActivityLogDayCountsAction,
  LoadActivityLogPageAction,
  UndoLedgerActivityAction,
} from "types/activityLog";
import {
  activityTouchesRecords,
  getActivityUndoLabel,
  getActivityUndoView,
  groupActivityDays,
  type ActivitySection,
} from "utils/activityLogDisplay";

import {
  saveActivityLogViewSnapshot,
  takeActivityLogViewSnapshot,
} from "./activityLogViewSnapshot";

export type ActivityLogFilters = {
  actorUserId: string | null;
  targetType: ActivityFilterType | null;
};

/** 展开的某一天：已读出的操作、下一页游标与读取状态。 */
export type ActivityDayState = {
  activities: LedgerActivity[];
  error: string | null;
  loading: boolean;
  nextCursor: ActivityLogCursor | null;
};

type ActivityDirectory = {
  members: Record<string, ActivityMember>;
  names: ActivityLogNames;
};

/** 合并名称表：成员与名称取并集（切换筛选后成员菜单里的人不会变少）。 */
export function mergeActivityDirectory(
  current: ActivityDirectory,
  page: Pick<ActivityLogPage, "members" | "names">,
): ActivityDirectory {
  return {
    members: { ...current.members, ...page.members },
    names: {
      accounts: { ...current.names.accounts, ...page.names.accounts },
      categories: { ...current.names.categories, ...page.names.categories },
      merchants: { ...current.names.merchants, ...page.names.merchants },
    },
  };
}

/** 默认展开：最新的一天和它所在的分组。 */
export function getDefaultActivityExpansion(sections: ActivitySection[]) {
  const section = sections[0];
  const day = section?.days[0]?.day ?? null;
  return {
    day,
    days: new Set(day ? [day] : []),
    sections: new Set(section ? [section.key] : []),
  };
}

function appendUnique(current: LedgerActivity[], next: LedgerActivity[]) {
  const known = new Set(current.map((activity) => activity.id));
  return [...current, ...next.filter((activity) => !known.has(activity.id))];
}

function dayStateFromPage(page: ActivityLogPage): ActivityDayState {
  return {
    activities: page.activities,
    error: null,
    loading: false,
    nextCursor: page.nextCursor,
  };
}

export function useActivityLog({
  initialDayCounts,
  initialDayPage,
  loadDayCountsAction,
  loadPageAction,
  now,
  undoAction,
}: {
  initialDayCounts: ActivityDayCount[];
  /** 默认展开那一天的第一页（SSR 一起读好）。 */
  initialDayPage: ActivityLogPage | null;
  loadDayCountsAction: LoadActivityLogDayCountsAction;
  loadPageAction: LoadActivityLogPageAction;
  now?: Date;
  undoAction: UndoLedgerActivityAction;
}) {
  const confirm = useConfirmDialog();
  const [dayCounts, setDayCounts] = useState(initialDayCounts);
  const sections = useMemo(
    () => groupActivityDays(dayCounts, now),
    [dayCounts, now],
  );
  const [initialExpansion] = useState(() =>
    getDefaultActivityExpansion(groupActivityDays(initialDayCounts, now)),
  );
  const [expandedSections, setExpandedSections] = useState(
    initialExpansion.sections,
  );
  const [expandedDays, setExpandedDays] = useState(initialExpansion.days);
  const [dayStates, setDayStates] = useState<Record<string, ActivityDayState>>(
    () =>
      initialExpansion.day && initialDayPage
        ? { [initialExpansion.day]: dayStateFromPage(initialDayPage) }
        : {},
  );
  const [directory, setDirectory] = useState<ActivityDirectory>(() => ({
    members: initialDayPage?.members ?? {},
    names: initialDayPage?.names ?? {
      accounts: {},
      categories: {},
      merchants: {},
    },
  }));
  const [filters, setFilters] = useState<ActivityLogFilters>({
    actorUserId: null,
    targetType: null,
  });
  const [countsLoading, setCountsLoading] = useState(false);
  const [countsError, setCountsError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [undoSucceeded, setUndoSucceeded] = useState(false);
  // 切换筛选后，旧筛选的读取结果作废。
  const generationRef = useRef(0);

  const loadDay = useCallback(
    async (
      day: string,
      before: ActivityLogCursor | null,
      nextFilters: ActivityLogFilters,
    ) => {
      const generation = generationRef.current;
      setDayStates((current) => ({
        ...current,
        [day]: {
          activities: current[day]?.activities ?? [],
          error: null,
          loading: true,
          nextCursor: current[day]?.nextCursor ?? null,
        },
      }));
      const state = await loadPageAction({ ...nextFilters, before, day });
      if (generation !== generationRef.current) return;
      const page = state.page;
      if (page)
        setDirectory((current) => mergeActivityDirectory(current, page));
      setDayStates((current) => {
        const previous = current[day];
        if (!page)
          return {
            ...current,
            [day]: {
              activities: previous?.activities ?? [],
              error: state.error ?? translate("activityLog.loadMoreFailed"),
              loading: false,
              nextCursor: previous?.nextCursor ?? null,
            },
          };
        return {
          ...current,
          [day]: {
            activities: before
              ? appendUnique(previous?.activities ?? [], page.activities)
              : page.activities,
            error: null,
            loading: false,
            nextCursor: page.nextCursor,
          },
        };
      });
    },
    [loadPageAction],
  );

  /** 重新读每天的条数；keepExpansion=false 时回到默认展开（切换筛选）。 */
  const reload = useCallback(
    async (nextFilters: ActivityLogFilters, keepExpansion: boolean) => {
      const generation = ++generationRef.current;
      setCountsLoading(true);
      const state = await loadDayCountsAction(nextFilters);
      if (generation !== generationRef.current) return;
      setCountsLoading(false);
      if (!state.dayCounts) {
        setCountsError(state.error ?? translate("activityLog.loadMoreFailed"));
        return;
      }
      setCountsError(null);
      setDayCounts(state.dayCounts);
      const known = new Set(state.dayCounts.map(({ day }) => day));
      let days: Set<string>;
      if (keepExpansion) {
        days = new Set([...expandedDays].filter((day) => known.has(day)));
      } else {
        const expansion = getDefaultActivityExpansion(
          groupActivityDays(state.dayCounts, now),
        );
        days = expansion.days;
        setExpandedSections(expansion.sections);
      }
      setExpandedDays(days);
      // 撤回后展开着的日子先保留旧内容，读完再替换；其他日子下次展开时重新读。
      setDayStates((current) =>
        Object.fromEntries(
          Object.entries(current).filter(
            ([day]) => keepExpansion && days.has(day),
          ),
        ),
      );
      await Promise.all(
        [...days].map((day) => loadDay(day, null, nextFilters)),
      );
    },
    [expandedDays, loadDay, loadDayCountsAction, now],
  );

  // 从记录页返回时，恢复点「查看记录」前的筛选、展开与滚动位置。
  useEffect(() => {
    const snapshot = takeActivityLogViewSnapshot();
    if (!snapshot) return;
    let cancelled = false;
    async function restore(view: NonNullable<typeof snapshot>) {
      const generation = ++generationRef.current;
      setFilters(view.filters);
      const filtered =
        view.filters.actorUserId !== null || view.filters.targetType !== null;
      let known = new Set(initialDayCounts.map(({ day }) => day));
      if (filtered) {
        setCountsLoading(true);
        const state = await loadDayCountsAction(view.filters);
        if (cancelled || generation !== generationRef.current) return;
        setCountsLoading(false);
        if (!state.dayCounts) {
          setCountsError(
            state.error ?? translate("activityLog.loadMoreFailed"),
          );
          return;
        }
        setDayCounts(state.dayCounts);
        known = new Set(state.dayCounts.map(({ day }) => day));
        setDayStates({});
      }
      const days = view.days.filter((day) => known.has(day));
      setExpandedSections(new Set(view.sections));
      setExpandedDays(new Set(days));
      await Promise.all(days.map((day) => loadDay(day, null, view.filters)));
      if (cancelled || generation !== generationRef.current) return;
      globalThis.requestAnimationFrame(() =>
        globalThis.scrollTo?.({ top: view.scrollY }),
      );
    }
    void restore(snapshot);
    return () => {
      cancelled = true;
    };
    // 只在进入页面时恢复一次。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 点「查看记录」离开前记下当前的浏览状态。 */
  const rememberView = useCallback(() => {
    saveActivityLogViewSnapshot({
      days: [...expandedDays],
      filters,
      scrollY: globalThis.scrollY,
      sections: [...expandedSections],
    });
  }, [expandedDays, expandedSections, filters]);

  const changeFilters = useCallback(
    (change: Partial<ActivityLogFilters>) => {
      const next = { ...filters, ...change };
      setFilters(next);
      void reload(next, false);
    },
    [filters, reload],
  );

  const toggleSection = useCallback((key: string) => {
    setExpandedSections((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }, []);

  const toggleDay = useCallback(
    (day: string) => {
      const expanding = !expandedDays.has(day);
      setExpandedDays((current) => {
        const next = new Set(current);
        if (!next.delete(day)) next.add(day);
        return next;
      });
      if (expanding && !dayStates[day]) void loadDay(day, null, filters);
    },
    [dayStates, expandedDays, filters, loadDay],
  );

  const loadMore = useCallback(
    (day: string) => {
      const state = dayStates[day];
      if (!state?.nextCursor || state.loading) return;
      void loadDay(day, state.nextCursor, filters);
    },
    [dayStates, filters, loadDay],
  );

  const retryDay = useCallback(
    (day: string) => {
      void loadDay(day, dayStates[day]?.nextCursor ?? null, filters);
    },
    [dayStates, filters, loadDay],
  );

  const undo = useCallback(
    async (activity: LedgerActivity) => {
      const view = getActivityUndoView(activity);
      if (view.kind !== "available") return;
      const batch = activity.targetCount > 1;
      const accepted = await confirm({
        action: async () => {
          const state = await undoAction(activity.id);
          if (!state.result)
            return state.error ?? translate("activityLog.loadMoreFailed");
          await reload(filters, true);
          return null;
        },
        confirmLabel: batch
          ? translate("activityLog.confirm.confirmCount", {
              count: String(view.undoableCount),
            })
          : translate("activityLog.confirm.confirm"),
        description:
          view.blockedCount > 0
            ? translate("activityLog.confirm.partial", {
                count: String(view.blockedCount),
              })
            : activityTouchesRecords(activity)
              ? translate("activityLog.confirm.balanceChanges")
              : undefined,
        pendingLabel: translate("activityLog.confirm.pending"),
        title: translate("activityLog.confirm.title", {
          verb: getActivityUndoLabel(activity),
        }),
      });
      if (!accepted) return;
      setSelectedId(null);
      setUndoSucceeded(true);
    },
    [confirm, filters, reload, undoAction],
  );

  const selected = useMemo(() => {
    if (!selectedId) return null;
    for (const state of Object.values(dayStates)) {
      const found = state.activities.find(
        (activity) => activity.id === selectedId,
      );
      if (found) return found;
    }
    return null;
  }, [dayStates, selectedId]);

  return {
    changeFilters,
    closeDetail: () => setSelectedId(null),
    closeUndoSuccess: () => setUndoSucceeded(false),
    countsError,
    countsLoading,
    dayStates,
    expandedDays,
    expandedSections,
    filters,
    loadMore,
    members: directory.members,
    names: directory.names,
    openDetail: setSelectedId,
    rememberView,
    retryDay,
    sections,
    selected,
    toggleDay,
    toggleSection,
    undo,
    undoSucceeded,
  };
}
