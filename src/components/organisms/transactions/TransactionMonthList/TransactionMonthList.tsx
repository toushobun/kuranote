"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";

import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { EmptyState } from "molecules/ui/EmptyState";
import { LoadMoreOnVisible } from "molecules/ui/LoadMoreOnVisible/LoadMoreOnVisible";
import { navigationPressBleedVar } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { swipeActionRowBackgroundVar } from "molecules/ui/SwipeActionRow/SwipeActionRow";
import { TransactionSharedPaymentNote } from "atoms/transactions/TransactionSharedPaymentNote";
import { TransactionGroupList } from "organisms/transactions/TransactionGroupList/TransactionGroupList";
import { statusBarBlurClearance } from "theme/statusBarBlur";
import { designTokens } from "theme/theme";
import { userThemeCardBorder } from "theme/userThemeCardSx";
import type {
  TransactionGroupPage,
  TransactionGroupSummaryItem,
  TransactionMonthPage,
  TransactionTimeGroupViewData,
} from "types/transactions";
import { InlineLoading } from "atoms/ui/InlineLoading/InlineLoading";
import { useBackgroundTask } from "lib/react/useBackgroundTask";
import { mergeUniqueById } from "utils/collections";
import { getCurrencySymbol } from "utils/currency";
import {
  applyPendingTransactionOverlay,
  type PendingTransactionOverlay,
} from "utils/transactionSaveQueue/pendingTransactionOverlay";
import { MissingExchangeRateNote } from "molecules/transactions/MissingExchangeRateNote/MissingExchangeRateNote";
import { transactionSharedPaymentMessages } from "utils/transactionMessages";
import { formatNumber, formatUnsignedCurrencyAmount } from "utils/transactions";

import { mergeTransactionDateGroups } from "./transactionMonthListUtils";
import { transactionListStickyTopVar } from "./transactionListStickyTop";
import { useTransactionListViewState } from "./useTransactionListViewState";
import {
  groupHeaderAttribute,
  readStickyTop,
  useStuckGroupHeaders,
} from "lib/react/useStuckGroupHeaders";
import { translate } from "i18n/translate";

const monthContentPaddingX = 0.75;

type TransactionMonthListProps = {
  loadGroupItemsAction?: (
    groupKey: string,
    offset: number,
  ) => Promise<TransactionMonthPage>;
  loadMoreGroupsAction?: (offset: number) => Promise<TransactionGroupPage>;
  /**
   * 展开某一组并滚到它（如商家详情页点每月柱状图，#1502）。
   * 每次点击换一个 id；这一组还没读到时先继续读取更多分组。
   */
  focusRequest?: { groupKey: string; id: number } | null;
  /** 待上传的记账（#1270）。筛选、搜索结果只传已有行的改动（不含新增）。 */
  pendingOverlay?: PendingTransactionOverlay;
  timeGroupView: TransactionTimeGroupViewData;
};

export const transactionGroupCollapseDuration = designTokens.motion.collapse;

export function TransactionMonthList(props: TransactionMonthListProps) {
  return (
    <TransactionMonthListContent
      key={getTimeGroupViewResetKey(props.timeGroupView)}
      {...props}
    />
  );
}

function TransactionMonthListContent({
  focusRequest = null,
  loadGroupItemsAction,
  loadMoreGroupsAction,
  pendingOverlay,
  timeGroupView,
}: TransactionMonthListProps) {
  const viewState = useTransactionListViewState(timeGroupView.groupBy);
  const [groups, setGroups] = useState(timeGroupView.groups);
  const [nextGroupOffset, setNextGroupOffset] = useState(
    timeGroupView.nextOffset,
  );
  const [expandedGroupIds, setExpandedGroupIds] = useState<Set<string>>(() =>
    createInitialExpandedGroupIds(timeGroupView),
  );
  const [dateGroupsByGroupId, setDateGroupsByGroupId] = useState(
    timeGroupView.initialDateGroupsByGroupId,
  );
  const [nextItemOffsetByGroupId, setNextItemOffsetByGroupId] = useState(
    timeGroupView.initialNextItemOffsetByGroupId,
  );
  const [groupLoadError, setGroupLoadError] = useState<string | null>(null);
  // 同一组分组下服务器刷新出新数据时（如后台上传完成，#1270）换上新内容，保留展开状态；
  // 其他已展开分组之后读取的内容先保留，避免整个列表收起。
  const [syncedTimeGroupView, setSyncedTimeGroupView] = useState(timeGroupView);
  if (syncedTimeGroupView !== timeGroupView) {
    setSyncedTimeGroupView(timeGroupView);
    setGroups((previous) => {
      const refreshedIds = new Set(
        timeGroupView.groups.map((group) => group.id),
      );
      return [
        ...timeGroupView.groups,
        ...previous.filter((group) => !refreshedIds.has(group.id)),
      ];
    });
    setDateGroupsByGroupId((previous) => ({
      ...previous,
      ...timeGroupView.initialDateGroupsByGroupId,
    }));
    setNextItemOffsetByGroupId((previous) => ({
      ...previous,
      ...timeGroupView.initialNextItemOffsetByGroupId,
    }));
  }
  const [itemLoadErrorByGroupId, setItemLoadErrorByGroupId] = useState<
    Record<string, string>
  >({});
  const [isGroupPending, runGroupTask] = useBackgroundTask();
  const [, runItemTask] = useBackgroundTask();
  const loadingGroupsRef = useRef(false);
  const loadingItemGroupIdsRef = useRef(new Set<string>());
  const [loadingItemGroupIds, setLoadingItemGroupIds] = useState<
    Record<string, boolean>
  >({});

  const loadGroupItems = useCallback(
    (group: TransactionGroupSummaryItem, offset: number) => {
      if (
        !loadGroupItemsAction ||
        loadingItemGroupIdsRef.current.has(group.id)
      ) {
        return;
      }

      loadingItemGroupIdsRef.current.add(group.id);
      setLoadingItemGroupIds((prev) => ({ ...prev, [group.id]: true }));
      setItemLoadErrorByGroupId((prev) => omitRecordKey(prev, group.id));

      void runItemTask(async () => {
        try {
          const page = await loadGroupItemsAction(group.key, offset);
          setDateGroupsByGroupId((prev) => ({
            ...prev,
            [group.id]:
              offset === 0
                ? page.groups
                : mergeTransactionDateGroups(prev[group.id] ?? [], page.groups),
          }));
          setNextItemOffsetByGroupId((prev) => ({
            ...prev,
            [group.id]: page.nextOffset,
          }));
        } catch {
          setItemLoadErrorByGroupId((prev) => ({
            ...prev,
            [group.id]: translate(
              "transactionUi.TransactionMonthList.itemsLoadFailed",
            ),
          }));
        } finally {
          loadingItemGroupIdsRef.current.delete(group.id);
          setLoadingItemGroupIds((prev) => omitRecordKey(prev, group.id));
        }
      });
    },
    [loadGroupItemsAction, runItemTask],
  );

  const toggleGroup = useCallback(
    (group: TransactionGroupSummaryItem, header: HTMLElement) => {
      const isExpanded = expandedGroupIds.has(group.id);

      if (isExpanded) keepStickyHeaderInPlace(header);

      if (!isExpanded && !(group.id in dateGroupsByGroupId)) {
        loadGroupItems(group, 0);
      }

      const next = new Set(expandedGroupIds);
      if (isExpanded) {
        next.delete(group.id);
      } else {
        next.add(group.id);
      }
      setExpandedGroupIds(next);
      viewState.write({ expandedGroupIds: [...next] });
    },
    [dateGroupsByGroupId, expandedGroupIds, loadGroupItems, viewState],
  );

  // 从记录页返回时恢复展开的分组与滚动位置（#1279）。只在挂载时恢复一次，
  // 在绘制前换掉默认展开，避免先闪一下第一个分组。
  const hasRestoredViewRef = useRef(false);
  // 恢复时分组直接展开 / 收起，不播放折叠动画。
  const [isRestoringView, setIsRestoringView] = useState(false);
  const pendingScrollYRef = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (hasRestoredViewRef.current) return;
    hasRestoredViewRef.current = true;
    const saved = viewState.read();
    if (!saved) return;

    const restoredGroups = groups.filter((group) =>
      saved.expandedGroupIds.includes(group.id),
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage 只能在客户端挂载后读取，绘制前换掉默认展开。
    setIsRestoringView(true);
    setExpandedGroupIds(new Set(restoredGroups.map((group) => group.id)));
    for (const group of restoredGroups) {
      if (!(group.id in dateGroupsByGroupId)) loadGroupItems(group, 0);
    }
    if (saved.scrollY !== undefined) {
      pendingScrollYRef.current = saved.scrollY;
      viewState.write({
        expandedGroupIds: restoredGroups.map((group) => group.id),
      });
    }
  }, [dateGroupsByGroupId, groups, loadGroupItems, viewState]);

  useEffect(() => {
    if (!isRestoringView) return;
    const frame = globalThis.requestAnimationFrame(() =>
      setIsRestoringView(false),
    );
    return () => globalThis.cancelAnimationFrame(frame);
  }, [isRestoringView]);

  // 展开的分组读完内容后再滚回原来的位置。
  useEffect(() => {
    const scrollY = pendingScrollYRef.current;
    if (scrollY === null) return;
    const isWaiting = [...expandedGroupIds].some(
      (groupId) =>
        !(groupId in dateGroupsByGroupId) &&
        !(groupId in itemLoadErrorByGroupId),
    );
    if (isWaiting) return;
    pendingScrollYRef.current = null;
    globalThis.scrollTo?.({ top: scrollY });
  }, [dateGroupsByGroupId, expandedGroupIds, itemLoadErrorByGroupId]);

  // 点进记录前记下滚动位置，返回时恢复。
  const rememberScrollBeforeOpen = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (!(event.target instanceof Element) || !event.target.closest("a")) {
        return;
      }
      viewState.write({
        expandedGroupIds: [...expandedGroupIds],
        scrollY: globalThis.scrollY,
      });
    },
    [expandedGroupIds, viewState],
  );

  const listRef = useRef<HTMLDivElement>(null);
  useStuckGroupHeaders(listRef, [...expandedGroupIds].join("|"));

  const loadMoreGroups = useCallback(() => {
    if (
      nextGroupOffset === null ||
      isGroupPending ||
      loadingGroupsRef.current ||
      !loadMoreGroupsAction
    ) {
      return;
    }

    const offset = nextGroupOffset;
    loadingGroupsRef.current = true;
    setGroupLoadError(null);
    void runGroupTask(async () => {
      try {
        const page = await loadMoreGroupsAction(offset);
        setGroups((prev) => mergeUniqueById(prev, page.groups));
        setNextGroupOffset(page.nextOffset);
      } catch {
        setGroupLoadError(
          translate("transactionUi.TransactionMonthList.groupsLoadFailed"),
        );
      } finally {
        loadingGroupsRef.current = false;
      }
    });
  }, [isGroupPending, loadMoreGroupsAction, nextGroupOffset, runGroupTask]);

  const handledFocusIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!focusRequest || handledFocusIdRef.current === focusRequest.id) return;
    const group = groups.find((item) => item.key === focusRequest.groupKey);
    if (!group) {
      if (nextGroupOffset === null) {
        handledFocusIdRef.current = focusRequest.id;
      } else {
        loadMoreGroups();
      }
      return;
    }
    handledFocusIdRef.current = focusRequest.id;
    if (!expandedGroupIds.has(group.id)) {
      if (!(group.id in dateGroupsByGroupId)) loadGroupItems(group, 0);
      const next = new Set(expandedGroupIds).add(group.id);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 要等更多分组读到后才能展开，只能在读取结果到达后的 effect 里处理。
      setExpandedGroupIds(next);
      viewState.write({ expandedGroupIds: [...next] });
    }
    globalThis.requestAnimationFrame(() => {
      listRef.current
        ?.querySelector(`[data-group-key="${CSS.escape(group.key)}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [
    dateGroupsByGroupId,
    expandedGroupIds,
    focusRequest,
    groups,
    loadGroupItems,
    loadMoreGroups,
    nextGroupOffset,
    viewState,
  ]);

  if (groups.length === 0) {
    return (
      <EmptyState
        title={translate("transactionUi.TransactionMonthList.empty")}
      />
    );
  }

  return (
    <Stack
      onClickCapture={rememberScrollBeforeOpen}
      ref={listRef}
      spacing={1.1}
    >
      <Box>
        {groups.map((group, groupIndex) => {
          const isExpanded = expandedGroupIds.has(group.id);
          const loadedDateGroups = dateGroupsByGroupId[group.id];
          const dateGroups =
            loadedDateGroups && pendingOverlay
              ? applyPendingTransactionOverlay(
                  loadedDateGroups,
                  pendingOverlay,
                  {
                    currency: group.summary.currency,
                    ...(timeGroupView.groupBy === "month"
                      ? { monthKey: group.key }
                      : {}),
                  },
                )
              : loadedDateGroups;
          const isItemLoading = Boolean(loadingItemGroupIds[group.id]);
          const itemLoadError = itemLoadErrorByGroupId[group.id];
          const nextItemOffset = nextItemOffsetByGroupId[group.id] ?? null;
          const isLastGroup = groupIndex === groups.length - 1;

          return (
            <Box
              data-group-key={group.key}
              key={group.id}
              sx={{
                borderBottom: isLastGroup ? "none" : userThemeCardBorder,
                // 滚到这一组时停在页面吸顶的一排下面。
                scrollMarginTop: groupHeaderStickyTop,
              }}
            >
              <Box
                role="button"
                aria-expanded={isExpanded}
                {...{ [groupHeaderAttribute]: "" }}
                tabIndex={0}
                onClick={(e) => toggleGroup(group, e.currentTarget)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleGroup(group, e.currentTarget);
                  }
                }}
                sx={{
                  ...groupHeaderStickySx,
                  borderBottom: isExpanded
                    ? userThemeCardBorder
                    : "1px solid transparent",
                  cursor: "pointer",
                  minHeight: 72,
                  outline: "none",
                  px: 0.4,
                  py: 2,
                  userSelect: "none",
                  WebkitTapHighlightColor: "transparent",
                  "&:focus-visible": {
                    outline: "2px solid var(--user-theme-action-text)",
                    outlineOffset: "-2px",
                  },
                }}
              >
                <Stack
                  direction="row"
                  spacing={0.9}
                  sx={{ alignItems: "center", minWidth: 0 }}
                >
                  <Typography
                    noWrap
                    sx={{
                      color: "var(--user-theme-balance-text)",
                      flex: 1,
                      fontSize: 16,
                      fontWeight: 700,
                      minWidth: 0,
                    }}
                  >
                    {group.label}
                  </Typography>

                  {timeGroupView.groupBy === "specialStatus" ? (
                    <Typography
                      sx={{
                        color: "text.secondary",
                        flexShrink: 0,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {translate(
                        "transactionUi.TransactionMonthList.transactionCount",
                        {
                          transactionCount: String(group.transactionCount),
                        },
                      )}
                    </Typography>
                  ) : null}

                  <Stack
                    spacing={0.9}
                    sx={{
                      alignItems: "flex-end",
                      flexShrink: 0,
                      justifyContent: "center",
                    }}
                  >
                    <>
                      <SummaryLine
                        label={translate(
                          "transactionUi.TransactionMonthList.balance",
                        )}
                        labelColor="text.secondary"
                        labelFontWeight={400}
                        value={formatSignedSummaryAmount(
                          group.summary.balance,
                          group.summary.currency,
                        )}
                      />
                      <Stack direction="row" spacing={0.8} sx={{ minWidth: 0 }}>
                        <SummaryLine
                          label={translate(
                            "transactionUi.TransactionMonthList.income",
                          )}
                          labelColor="var(--user-theme-income-amount)"
                          value={formatUnsignedCurrencyAmount(
                            group.summary.income,
                            group.summary.currency,
                          )}
                        />
                        <SummaryLine
                          label={translate(
                            "transactionUi.TransactionMonthList.expense",
                          )}
                          labelColor="var(--user-theme-negative-amount)"
                          value={formatUnsignedCurrencyAmount(
                            group.summary.expense,
                            group.summary.currency,
                          )}
                        />
                      </Stack>
                    </>
                  </Stack>

                  <KeyboardArrowDownRoundedIcon
                    sx={{
                      color: "text.secondary",
                      flexShrink: 0,
                      fontSize: 20,
                      transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                      transition: `transform ${transactionGroupCollapseDuration}ms ease`,
                    }}
                  />
                </Stack>
                <MissingExchangeRateNote
                  missingRateCount={group.summary.missingRateCount}
                  align="right"
                />
                {group.sharedPayment ? (
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "flex-end",
                      mt: 0.8,
                    }}
                  >
                    <TransactionSharedPaymentNote
                      label={transactionSharedPaymentMessages.groupSummary(
                        group.sharedPayment.recordCount,
                        formatUnsignedCurrencyAmount(
                          group.sharedPayment.recordTotalAmount,
                          group.summary.currency,
                        ),
                      )}
                    />
                  </Box>
                ) : null}
              </Box>

              <Collapse
                in={isExpanded}
                onExited={clampScrollToDocumentEnd}
                timeout={isRestoringView ? 0 : transactionGroupCollapseDuration}
                unmountOnExit
              >
                <Stack
                  spacing={1.4}
                  sx={{
                    pb: 0,
                    px: monthContentPaddingX,
                    pt: 1.2,
                    // 记录行按下颜色：手机上左右一直盖到屏幕边缘（整行），
                    // 电脑端贴到这一层的边缘。50% 是 ::before 所在行的宽度，行在屏幕中居中。
                    [navigationPressBleedVar]: `${monthContentPaddingX * 8}px`,
                    // 左滑时行保持明细页的底色（#1387）。
                    [swipeActionRowBackgroundVar]:
                      "var(--user-theme-tx-page-bg)",
                    "@media (max-width: 599.95px)": {
                      [navigationPressBleedVar]: "calc(50vw - 50%)",
                    },
                  }}
                >
                  {dateGroups ? (
                    dateGroups.length > 0 ? (
                      <TransactionGroupList
                        groups={dateGroups}
                        showSummary={false}
                      />
                    ) : (
                      <EmptyState
                        title={translate(
                          "transactionUi.TransactionMonthList.groupEmpty",
                        )}
                      />
                    )
                  ) : null}

                  {isItemLoading && !dateGroups ? <InlineLoading /> : null}

                  <LoadMoreOnVisible
                    enabled={
                      Boolean(dateGroups) &&
                      nextItemOffset !== null &&
                      !itemLoadError
                    }
                    isLoading={isItemLoading}
                    onVisible={() => {
                      if (nextItemOffset !== null) {
                        loadGroupItems(group, nextItemOffset);
                      }
                    }}
                  />

                  {itemLoadError ? (
                    <InlineLoadError
                      message={itemLoadError}
                      onRetry={() => loadGroupItems(group, nextItemOffset ?? 0)}
                    />
                  ) : null}
                </Stack>
              </Collapse>
            </Box>
          );
        })}
      </Box>

      <LoadMoreOnVisible
        enabled={nextGroupOffset !== null && !groupLoadError}
        isLoading={isGroupPending}
        onVisible={loadMoreGroups}
      />

      {groupLoadError ? (
        <InlineLoadError message={groupLoadError} onRetry={loadMoreGroups} />
      ) : null}
    </Stack>
  );
}

// 展开的分组往下滑时，分组标题停在页面顶部，随时可以点击收起。
// 只在所属分组的范围内吸顶，滑到下一个分组时被下一个标题顶走。
// App 模式下停在状态栏模糊区域下方，吸顶时（data-stuck）用同色盖住标题上方，不透出滚动内容。
const groupHeaderStickyTop = `var(${transactionListStickyTopVar}, calc(env(safe-area-inset-top, 0px) + ${statusBarBlurClearance}))`;

const groupHeaderStickySx = {
  bgcolor: "var(--user-theme-tx-page-bg)",
  position: "sticky",
  top: groupHeaderStickyTop,
  zIndex: 2,
  "&[data-stuck]::before": {
    bgcolor: "inherit",
    bottom: "100%",
    content: '""',
    height: groupHeaderStickyTop,
    left: 0,
    position: "absolute",
    right: 0,
  },
} as const;

/**
 * 在吸顶状态下收起分组时，先把页面滚到让分组从标题处开始，
 * 标题留在原位，收起后画面停在这个分组上，不会跳到很远的地方。
 */
function keepStickyHeaderInPlace(header: HTMLElement) {
  const group = header.parentElement;
  if (!group) return;
  const offset = group.getBoundingClientRect().top - readStickyTop(header);
  if (offset >= 0) return;
  globalThis.scrollTo?.({ top: globalThis.scrollY + offset });
}

/**
 * 收起后页面变短时，滚动位置可能超出页面底部。iPhone 上不会自动重绘，
 * 画面只剩背景色（看起来变白），所以收起结束后主动滚回页面范围内。
 */
function clampScrollToDocumentEnd() {
  const maxScrollY = Math.max(
    0,
    globalThis.document.documentElement.scrollHeight - globalThis.innerHeight,
  );
  if (globalThis.scrollY > maxScrollY) {
    globalThis.scrollTo?.({ top: maxScrollY });
  }
}

function SummaryLine({
  label,
  labelColor = "text.primary",
  labelFontWeight = 700,
  value,
}: {
  label: string;
  labelColor?: string;
  labelFontWeight?: number;
  value: string;
}) {
  return (
    <Stack direction="row" spacing={0.6} sx={{ alignItems: "baseline" }}>
      <Typography
        sx={{
          color: labelColor,
          fontSize: 11,
          fontWeight: labelFontWeight,
          lineHeight: 1.15,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </Typography>
      <Typography
        sx={{
          color: "text.primary",
          fontSize: 12,
          fontWeight: 700,
          lineHeight: 1.15,
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </Typography>
    </Stack>
  );
}

function InlineLoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        alignItems: "center",
        justifyContent: "center",
        px: 1,
        py: 1.2,
      }}
    >
      <Typography color="error" sx={{ fontSize: 12, fontWeight: 800 }}>
        {message}
      </Typography>
      <Button
        onClick={onRetry}
        size="small"
        sx={{
          borderRadius: `${designTokens.radius.full}px`,
          color: "var(--user-theme-action-text)",
          fontSize: 12,
          fontWeight: 900,
        }}
      >
        {translate("transactionUi.TransactionMonthList.retry")}
      </Button>
    </Stack>
  );
}

function createInitialExpandedGroupIds(
  timeGroupView: TransactionTimeGroupViewData,
) {
  return timeGroupView.initialExpandedGroupId
    ? new Set([timeGroupView.initialExpandedGroupId])
    : new Set<string>();
}

function getTimeGroupViewResetKey(timeGroupView: TransactionTimeGroupViewData) {
  return [
    timeGroupView.groupBy,
    timeGroupView.initialExpandedGroupId ?? "none",
    timeGroupView.groups.map((group) => group.id).join("|"),
  ].join(":");
}

function omitRecordKey<T>(record: Record<string, T>, key: string) {
  return Object.fromEntries(
    Object.entries(record).filter(([recordKey]) => recordKey !== key),
  );
}

function formatSignedSummaryAmount(amount: string, currency: string) {
  const currencySymbol = getCurrencySymbol(currency);
  const value = Number(amount);

  if (!Number.isFinite(value))
    return `${currencySymbol}${formatNumber(amount, currency)}`;
  if (value === 0) return `${currencySymbol}0`;

  const sign = value < 0 ? "-" : "";
  return `${sign}${currencySymbol}${formatNumber(String(Math.abs(value)), currency)}`;
}
