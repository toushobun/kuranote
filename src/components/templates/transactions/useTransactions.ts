import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

import { rememberTransactionListHref } from "lib/navigation/lastTransactionListHref";
import { useBackgroundTask } from "lib/react/useBackgroundTask";
import { useTransactionSaveQueue } from "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider";

import type {
  TransactionFilterOptions,
  TransactionFilters,
  TransactionGroupBy,
  TransactionGroupPage,
  TransactionMonthPage,
  TransactionTimeGroupViewData,
} from "types/transactions";
import { defaultTransactionFilters } from "types/transactions";

import {
  readStaleTransactionListUrlSettings,
  transactionsListHref,
  type TransactionListDisplaySettings,
} from "./transactionListUrl";
import { transactionFilterMessages } from "./transactionFilterConfig";
import {
  buildActiveFilterChips,
  hasActiveTransactionFilters,
  removeActiveFilter,
  serializeTransactionFilters,
  type TransactionActiveFilterKey,
} from "./transactionFilterUtils";

export type UseTransactionsParams = {
  filterOptions: TransactionFilterOptions;
  /** 网址里带的筛选（#1279），由服务端校验后与 timeGroupView 一起读取。 */
  initialFilters?: TransactionFilters;
  /** 从统计页点进来时的返回目标（#1337），改筛选时保留在网址里。 */
  returnTo?: string;
  isLoading: boolean;
  loadFilteredGroupItemsAction?: (
    groupBy: TransactionGroupBy,
    groupKey: string,
    offset: number,
    filters: TransactionFilters,
  ) => Promise<TransactionMonthPage>;
  loadFilteredGroupsAction?: (
    groupBy: TransactionGroupBy,
    offset: number,
    filters: TransactionFilters,
  ) => Promise<TransactionGroupPage>;
  loadGroupItemsAction?: (
    groupKey: string,
    offset: number,
  ) => Promise<TransactionMonthPage>;
  loadGroupViewAction?: (
    groupBy: TransactionGroupBy,
    filters: TransactionFilters,
  ) => Promise<TransactionTimeGroupViewData>;
  loadMoreGroupsAction?: (offset: number) => Promise<TransactionGroupPage>;
  timeGroupView: TransactionTimeGroupViewData;
};

type ApplyGroupAndFiltersOptions = {
  onSettled?: () => void;
};

export function useTransactions({
  filterOptions,
  initialFilters = defaultTransactionFilters,
  returnTo,
  isLoading,
  loadFilteredGroupItemsAction,
  loadFilteredGroupsAction,
  loadGroupItemsAction,
  loadGroupViewAction,
  loadMoreGroupsAction,
  timeGroupView,
}: UseTransactionsParams) {
  const [groupView, setGroupView] = useState(timeGroupView);
  const [appliedFilters, setAppliedFilters] =
    useState<TransactionFilters>(initialFilters);
  // 浏览器后退时页面数据可能是改筛选之前的缓存（#1431）：按网址里的设置重新读取，读取中显示骨架。
  const [staleUrlSettings] = useState(() =>
    readStaleTransactionListUrlSettings({
      filters: initialFilters,
      groupBy: timeGroupView.groupBy,
    }),
  );
  const [isRestoringUrl, setIsRestoringUrl] = useState(
    staleUrlSettings !== null && Boolean(loadGroupViewAction),
  );
  const [draftGroupBy, setDraftGroupBy] = useState<TransactionGroupBy>(
    staleUrlSettings?.groupBy ?? timeGroupView.groupBy,
  );
  const [draftFilters, setDraftFilters] = useState<TransactionFilters>(
    staleUrlSettings?.filters ?? initialFilters,
  );
  const [isClearingFilters, setIsClearingFilters] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterDialogErrorMessage, setFilterDialogErrorMessage] = useState<
    string | null
  >(null);
  const [isPending, runTask] = useBackgroundTask();
  // 批量删除后重新读取列表时加一，让明细列表重新挂载（按保存的展开与滚动位置恢复）。
  const [viewVersion, setViewVersion] = useState(0);
  const latestRequestIdRef = useRef(0);

  const appliedFilterKey = useMemo(
    () => serializeTransactionFilters(appliedFilters),
    [appliedFilters],
  );
  const hasActiveFilters = hasActiveTransactionFilters(appliedFilters);
  const hasCustomGroup = groupView.groupBy !== "month";
  const hasActiveDisplaySettings = hasActiveFilters || hasCustomGroup;
  // 后台上传完成后服务器刷新出新的列表数据（#1270）：按网址读出的筛选、分组与当前显示的
  // 一致时换成新数据（筛选结果也跟着更新）；不一致的是改筛选前的旧数据，不用。
  const [syncedTimeGroupView, setSyncedTimeGroupView] = useState(timeGroupView);
  if (syncedTimeGroupView !== timeGroupView) {
    setSyncedTimeGroupView(timeGroupView);
    if (
      timeGroupView.groupBy === groupView.groupBy &&
      serializeTransactionFilters(initialFilters) === appliedFilterKey
    ) {
      setGroupView(timeGroupView);
    }
  }
  // 切到别的页面再点底部导航「明细」回来时，照旧显示现在的筛选与分组（#1279）。
  // 从统计页带来的返回目标不记：从导航进来时不该再有回统计的返回键。
  const ledgerId = useTransactionSaveQueue()?.ledgerId ?? null;
  useEffect(() => {
    if (!ledgerId) return;
    rememberTransactionListHref(
      ledgerId,
      transactionsListHref({
        filters: appliedFilters,
        groupBy: groupView.groupBy,
      }),
    );
    // appliedFilterKey 代表 appliedFilters 的内容。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appliedFilterKey, groupView.groupBy, ledgerId]);
  const activeFilterChips = useMemo(
    () =>
      buildActiveFilterChips(appliedFilters, filterOptions, groupView.groupBy),
    [appliedFilters, filterOptions, groupView.groupBy],
  );
  // 读取中显示即将应用的条件（应用、去掉条件时都会先更新草稿）。
  const loadingFilterChips = useMemo(
    () =>
      isPending || isRestoringUrl
        ? buildActiveFilterChips(draftFilters, filterOptions, draftGroupBy)
        : activeFilterChips,
    [
      activeFilterChips,
      draftFilters,
      draftGroupBy,
      filterOptions,
      isPending,
      isRestoringUrl,
    ],
  );
  const displayLoading = isLoading || isPending || isRestoringUrl;
  const showFilterEmptyState =
    hasActiveFilters && groupView.groups.length === 0;

  function loadGroupItems(groupKey: string, offset: number) {
    if (loadFilteredGroupItemsAction) {
      return loadFilteredGroupItemsAction(
        groupView.groupBy,
        groupKey,
        offset,
        appliedFilters,
      );
    }

    if (loadGroupItemsAction) return loadGroupItemsAction(groupKey, offset);

    return Promise.resolve({ groups: [], nextOffset: null });
  }

  function loadMoreGroups(offset: number) {
    if (loadFilteredGroupsAction) {
      return loadFilteredGroupsAction(
        groupView.groupBy,
        offset,
        appliedFilters,
      );
    }

    if (loadMoreGroupsAction) return loadMoreGroupsAction(offset);

    return Promise.resolve({
      groupBy: groupView.groupBy,
      groups: [],
      nextOffset: null,
    });
  }

  function applyGroupAndFilters(
    nextGroupBy: TransactionGroupBy,
    nextFilters: TransactionFilters,
    options: ApplyGroupAndFiltersOptions = {},
  ) {
    if (!loadGroupViewAction) {
      replaceListUrl({ filters: nextFilters, groupBy: nextGroupBy, returnTo });
      setAppliedFilters(nextFilters);
      setDraftFilters(nextFilters);
      setDraftGroupBy(nextGroupBy);
      setGroupView((prev) => ({ ...prev, groupBy: nextGroupBy }));
      setFilterDialogErrorMessage(null);
      setIsFilterOpen(false);
      options.onSettled?.();
      return;
    }

    const requestId = latestRequestIdRef.current + 1;
    latestRequestIdRef.current = requestId;
    setFilterDialogErrorMessage(null);

    void runTask(async () => {
      try {
        const nextView = await loadGroupViewAction(nextGroupBy, nextFilters);

        if (latestRequestIdRef.current !== requestId) return;

        replaceListUrl({
          filters: nextFilters,
          groupBy: nextGroupBy,
          returnTo,
        });
        setGroupView(nextView);
        setAppliedFilters(nextFilters);
        setDraftFilters(nextFilters);
        setDraftGroupBy(nextGroupBy);
        setIsFilterOpen(false);
      } catch {
        if (latestRequestIdRef.current !== requestId) return;
        setFilterDialogErrorMessage(transactionFilterMessages.loadFailed);
      } finally {
        options.onSettled?.();
      }
    });
  }

  const startUrlRestore = useEffectEvent(
    (settings: TransactionListDisplaySettings) => {
      if (!loadGroupViewAction) return null;
      const requestId = latestRequestIdRef.current + 1;
      latestRequestIdRef.current = requestId;
      const isLatest = () => latestRequestIdRef.current === requestId;
      return loadGroupViewAction(settings.groupBy, settings.filters)
        .then((nextView) => {
          if (!isLatest()) return;
          setGroupView(nextView);
          setAppliedFilters(settings.filters);
        })
        .catch(() => {
          // 读取失败时回到页面原有的数据与条件，网址也改回去，避免显示与条件不符。
          if (!isLatest()) return;
          setDraftFilters(initialFilters);
          setDraftGroupBy(timeGroupView.groupBy);
          replaceListUrl({
            filters: initialFilters,
            groupBy: timeGroupView.groupBy,
            returnTo,
          });
        })
        .finally(() => setIsRestoringUrl(false));
    },
  );
  useEffect(() => {
    if (staleUrlSettings) void startUrlRestore(staleUrlSettings);
  }, [staleUrlSettings]);

  /** 明细页上直接改条件（去掉一个 / 全部清除），不经过筛选抽屉。 */
  function applyFromPage(
    nextGroupBy: TransactionGroupBy,
    nextFilters: TransactionFilters,
  ) {
    setIsClearingFilters(true);
    setDraftGroupBy(nextGroupBy);
    setDraftFilters(nextFilters);
    applyGroupAndFilters(nextGroupBy, nextFilters, {
      onSettled: () => setIsClearingFilters(false),
    });
  }

  function clearFilters() {
    applyFromPage("month", defaultTransactionFilters);
  }

  function removeFilter(key: TransactionActiveFilterKey) {
    if (key === "groupBy") {
      applyFromPage("month", appliedFilters);
      return;
    }
    applyFromPage(groupView.groupBy, removeActiveFilter(appliedFilters, key));
  }

  /**
   * 批量删除等改动后，按当前分组与筛选重新读取列表（不显示骨架）。
   * 读取失败时保留原来的分组，列表重新挂载后各分组内容仍会重新读取。
   */
  async function refreshView() {
    if (loadGroupViewAction) {
      try {
        setGroupView(
          await loadGroupViewAction(groupView.groupBy, appliedFilters),
        );
      } catch {
        // 分组合计读取失败不影响下面重新读取各分组的明细。
      }
    }
    setViewVersion((version) => version + 1);
  }

  function openFilterDialog() {
    setDraftGroupBy(groupView.groupBy);
    setDraftFilters(appliedFilters);
    setFilterDialogErrorMessage(null);
    setIsFilterOpen(true);
  }

  function closeFilterDialog() {
    setFilterDialogErrorMessage(null);
    setIsFilterOpen(false);
  }

  function resetDraftFilters() {
    setFilterDialogErrorMessage(null);
    setDraftGroupBy("month");
    setDraftFilters(defaultTransactionFilters);
  }

  function applyDraftFilters() {
    setIsClearingFilters(false);
    applyGroupAndFilters(draftGroupBy, draftFilters);
  }

  return {
    activeFilterChips,
    appliedFilterKey,
    appliedFilters,
    clearFilters,
    closeFilterDialog,
    displayLoading,
    draftFilters,
    draftGroupBy,
    filterDialogErrorMessage,
    groupView,
    hasActiveDisplaySettings,
    hasActiveFilters,
    isClearingFilters,
    isFilterOpen,
    isPending,
    loadGroupItems,
    loadMoreGroups,
    loadingFilterChips,
    onApplyDraftFilters: applyDraftFilters,
    onChangeDraftFilters: setDraftFilters,
    onChangeDraftGroupBy: setDraftGroupBy,
    openFilterDialog,
    refreshView,
    removeFilter,
    resetDraftFilters,
    showFilterEmptyState,
    viewVersion,
  };
}

/**
 * 应用后的分组与筛选写进网址（#1279）：只换网址不重新读取页面，
 * 从记录页返回或刷新时由服务端按网址恢复。
 */
function replaceListUrl(settings: TransactionListDisplaySettings) {
  globalThis.history.replaceState(null, "", transactionsListHref(settings));
}
