"use client";

import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { type MouseEvent, type ReactNode, useState } from "react";

import { statisticsMonthHref } from "config/paths";
import { translate } from "i18n/translate";
import { PageRefreshingStatus } from "lib/pageCache/PageRefreshing";
import { FlowTypeTabs } from "molecules/transactions/FlowTypeTabs/FlowTypeTabs";
import { getTransactionListReturnTo } from "lib/navigation/transactionReturnTo";
import { useReturnScrollRestore } from "lib/navigation/useReturnScrollRestore";
import { EmptyState } from "molecules/ui/EmptyState";
import { StatisticsDailyChart } from "organisms/statistics/StatisticsDailyChart/StatisticsDailyChart";
import { StatisticsRankingCard } from "organisms/statistics/StatisticsRankingCard/StatisticsRankingCard";
import { StatisticsShareChart } from "organisms/statistics/StatisticsShareChart/StatisticsShareChart";
import { StatisticsSummaryCard } from "organisms/statistics/StatisticsSummaryCard/StatisticsSummaryCard";
import { statisticsTitleSx } from "organisms/statistics/statisticsStyles";
import { designTokens } from "theme/theme";
import type {
  StatisticsFlowType,
  StatisticsRankingKind,
  StatisticsViewData,
} from "types/statistics";
import { buildShareSlices } from "utils/statistics";

import {
  statisticsPageContentSpacing,
  statisticsPageContentSx,
} from "./statisticsPageLayout";
import {
  parseStatisticsViewParams,
  rankingTransactionsHref,
  statisticsViewHref,
} from "./statisticsUrl";

type StatisticsTemplateProps = StatisticsViewData & {
  /** 网址里的收支方向与排行页签（从明细页返回时恢复，#1337）。 */
  initialFlowType?: StatisticsFlowType;
  initialRankingKind?: StatisticsRankingKind;
};

export function StatisticsTemplate({
  elapsedDayCount,
  initialFlowType = "expense",
  initialRankingKind = "category",
  month,
  monthLabel,
  nextMonth,
  previousMonth,
  summary,
  expense,
  income,
}: StatisticsTemplateProps) {
  // 切换月份时页面组件不会重新挂载，收支方向保持用户上次的选择。
  const [flowType, setFlowType] = useState(initialFlowType);
  const [rankingKind, setRankingKind] = useState(initialRankingKind);
  const flows = { expense, income };
  const itemHref = (kind: StatisticsRankingKind, itemId: string) =>
    rankingTransactionsHref(
      { flow: flowType, month, ranking: rankingKind },
      kind,
      itemId,
    );
  // 记住滚动位置：从明细返回、或从底部导航再点回统计时恢复。
  const rememberScroll = useReturnScrollRestore(
    statisticsViewHref({
      flow: initialFlowType,
      month,
      ranking: initialRankingKind,
    }),
    statisticsViewHref({ flow: flowType, month, ranking: rankingKind }),
  );
  const rememberScrollBeforeOpen = (event: MouseEvent<HTMLElement>) => {
    const href =
      event.target instanceof Element
        ? event.target.closest("a")?.getAttribute("href")
        : null;
    if (!href) return;
    const returnTo = getTransactionListReturnTo(
      new URL(href, globalThis.location.origin).searchParams.get("returnTo"),
    );
    if (returnTo) rememberScroll(returnTo);
  };
  const flow = flows[flowType];
  const total = summary[flowType];
  const slices = buildShareSlices(
    flow.categoryRanking,
    translate("statistics.page.shareOtherLabel"),
  );
  const hasRanking =
    flow.categoryRanking.length > 0 || flow.merchantRanking.length > 0;

  return (
    <Stack
      onClickCapture={rememberScrollBeforeOpen}
      spacing={statisticsPageContentSpacing}
      sx={statisticsPageContentSx}
    >
      <StatisticsPageHeader
        monthLabel={monthLabel}
        nextHref={statisticsMonthHref(nextMonth)}
        previousHref={statisticsMonthHref(previousMonth)}
      />

      <FlowTypeTabs
        ariaLabel={translate("statistics.page.flowTabsLabel")}
        onChange={setFlowType}
        value={flowType}
      />

      <StatisticsSummaryCard
        elapsedDayCount={elapsedDayCount}
        flowType={flowType}
        previousTotal={flow.previousTotal}
        summary={summary}
      />

      <StatisticsDailyChart
        currency={summary.currency}
        dailyAmounts={flow.dailyAmounts}
        elapsedDayCount={elapsedDayCount}
        title={translate(`statistics.page.dailyTrendTitles.${flowType}`)}
      />

      {hasRanking ? (
        <>
          {slices.length > 0 ? (
            <StatisticsShareChart
              centerLabel={translate(
                `statistics.page.shareCenterLabels.${flowType}`,
              )}
              currency={summary.currency}
              sliceHref={(slice) => itemHref("category", slice.id)}
              slices={slices}
              total={total}
            />
          ) : null}
          <StatisticsRankingCard
            categoryRanking={flow.categoryRanking}
            currency={summary.currency}
            emptyDescription={translate(
              `statistics.page.emptyRankingDescriptions.${flowType}`,
            )}
            itemHref={itemHref}
            kind={rankingKind}
            merchantRanking={flow.merchantRanking}
            onKindChange={setRankingKind}
            total={total}
          />
        </>
      ) : (
        <EmptyState
          description={translate(
            `statistics.page.emptyRankingDescriptions.${flowType}`,
          )}
          title={translate("statistics.page.emptyRankingTitle")}
        />
      )}
    </Stack>
  );
}

/**
 * 统计页标题与月份切换。加载画面里月份还不知道：箭头照常显示，月份画成骨架。
 */
export function StatisticsPageHeader({
  monthLabel,
  nextHref,
  previousHref,
}: {
  monthLabel?: string;
  nextHref?: string;
  previousHref?: string;
}) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: "center", justifyContent: "space-between" }}
    >
      <Stack direction="row" sx={{ alignItems: "center", minWidth: 0 }}>
        <Typography component="h1" sx={statisticsTitleSx}>
          {translate("statistics.page.title")}
        </Typography>
        <PageRefreshingStatus />
      </Stack>
      <Stack direction="row" sx={monthSwitcherSx}>
        <MonthSwitchButton
          href={previousHref}
          label={translate("statistics.page.monthSwitcher.previous")}
        >
          <ChevronLeftRoundedIcon />
        </MonthSwitchButton>
        {monthLabel ? (
          <Typography component="p" sx={monthLabelSx}>
            {monthLabel}
          </Typography>
        ) : (
          <Skeleton sx={{ ...monthLabelSx, mx: 0.5 }} width={88} />
        )}
        <MonthSwitchButton
          href={nextHref}
          label={translate("statistics.page.monthSwitcher.next")}
        >
          <ChevronRightRoundedIcon />
        </MonthSwitchButton>
      </Stack>
    </Stack>
  );
}

function MonthSwitchButton({
  children,
  href,
  label,
}: {
  children: ReactNode;
  href?: string;
  label: string;
}) {
  return href ? (
    <IconButton
      aria-label={label}
      component={NextLink}
      href={href}
      size="small"
      sx={monthButtonSx}
    >
      {children}
    </IconButton>
  ) : (
    <IconButton aria-label={label} size="small" sx={monthButtonSx}>
      {children}
    </IconButton>
  );
}

/** 加载画面里的「支出 / 收入」：按网址里的收支方向显示，读取完成前不能切换。 */
export function StatisticsLoadingFlowTabs() {
  const searchParams = useSearchParams();
  // 没有路由上下文（测试等）时用默认方向。
  const { flow } = parseStatisticsViewParams(
    searchParams ? Object.fromEntries(searchParams.entries()) : {},
  );
  return (
    <FlowTypeTabs
      ariaLabel={translate("statistics.page.flowTabsLabel")}
      disabled
      value={flow}
    />
  );
}

const monthSwitcherSx = {
  alignItems: "center",
  backgroundColor: "var(--user-theme-card-bg)",
  border: "1px solid var(--user-theme-card-border)",
  borderRadius: `${designTokens.radius.full}px`,
  boxShadow: "var(--user-theme-card-shadow)",
  px: 0.5,
};

const monthButtonSx = {
  color: "var(--user-theme-action-text)",
};

const monthLabelSx = {
  color: "var(--user-theme-balance-text)",
  fontSize: 16,
  fontWeight: 900,
  px: 0.5,
  whiteSpace: "nowrap",
};
