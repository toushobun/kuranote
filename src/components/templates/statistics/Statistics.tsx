"use client";

import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import { type MouseEvent, useState } from "react";

import { statisticsMonthHref } from "config/paths";
import {
  statisticsPageMessages,
  type StatisticsRankingKind,
} from "config/statisticsMessages";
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
import type { StatisticsFlowType, StatisticsViewData } from "types/statistics";
import { buildShareSlices } from "utils/statistics";

import {
  statisticsPageContentSpacing,
  statisticsPageContentSx,
} from "./statisticsPageLayout";
import { rankingTransactionsHref, statisticsViewHref } from "./statisticsUrl";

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
    statisticsPageMessages.shareOtherLabel,
  );
  const hasRanking =
    flow.categoryRanking.length > 0 || flow.merchantRanking.length > 0;

  return (
    <Stack
      onClickCapture={rememberScrollBeforeOpen}
      spacing={statisticsPageContentSpacing}
      sx={statisticsPageContentSx}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography component="h1" sx={statisticsTitleSx}>
          {statisticsPageMessages.title}
        </Typography>
        <Stack direction="row" sx={monthSwitcherSx}>
          <IconButton
            aria-label={statisticsPageMessages.monthSwitcher.previous}
            component={NextLink}
            href={statisticsMonthHref(previousMonth)}
            size="small"
            sx={monthButtonSx}
          >
            <ChevronLeftRoundedIcon />
          </IconButton>
          <Typography component="p" sx={monthLabelSx}>
            {monthLabel}
          </Typography>
          <IconButton
            aria-label={statisticsPageMessages.monthSwitcher.next}
            component={NextLink}
            href={statisticsMonthHref(nextMonth)}
            size="small"
            sx={monthButtonSx}
          >
            <ChevronRightRoundedIcon />
          </IconButton>
        </Stack>
      </Stack>

      <FlowTypeTabs
        ariaLabel={statisticsPageMessages.flowTabsLabel}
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
        title={statisticsPageMessages.dailyTrendTitles[flowType]}
      />

      {hasRanking ? (
        <>
          {slices.length > 0 ? (
            <StatisticsShareChart
              centerLabel={statisticsPageMessages.shareCenterLabels[flowType]}
              currency={summary.currency}
              sliceHref={(slice) => itemHref("category", slice.id)}
              slices={slices}
              total={total}
            />
          ) : null}
          <StatisticsRankingCard
            categoryRanking={flow.categoryRanking}
            currency={summary.currency}
            emptyDescription={
              statisticsPageMessages.emptyRankingDescriptions[flowType]
            }
            itemHref={itemHref}
            kind={rankingKind}
            merchantRanking={flow.merchantRanking}
            onKindChange={setRankingKind}
            total={total}
          />
        </>
      ) : (
        <EmptyState
          description={
            statisticsPageMessages.emptyRankingDescriptions[flowType]
          }
          title={statisticsPageMessages.emptyRankingTitle}
        />
      )}
    </Stack>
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
