"use client";

import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import { useState } from "react";

import { statisticsMonthHref } from "config/paths";
import { statisticsPageMessages } from "config/statisticsMessages";
import { EmptyState } from "molecules/ui/EmptyState";
import { SegmentTabs } from "molecules/ui/SegmentTabs";
import { StatisticsDailyChart } from "organisms/statistics/StatisticsDailyChart/StatisticsDailyChart";
import { StatisticsRankingCard } from "organisms/statistics/StatisticsRankingCard/StatisticsRankingCard";
import { StatisticsShareChart } from "organisms/statistics/StatisticsShareChart/StatisticsShareChart";
import { StatisticsSummaryCard } from "organisms/statistics/StatisticsSummaryCard/StatisticsSummaryCard";
import {
  statisticsSegmentTabsSx,
  statisticsTitleSx,
} from "organisms/statistics/statisticsStyles";
import { mainPageGutterInsetSx } from "templates/layout/mainPageGutter";
import { designTokens } from "theme/theme";
import type { StatisticsFlowType, StatisticsViewData } from "types/statistics";
import { buildShareSlices } from "utils/statistics";

type StatisticsTemplateProps = StatisticsViewData;

const flowTypes = [
  "expense",
  "income",
] as const satisfies readonly StatisticsFlowType[];
const flowTabItems = flowTypes.map((flowType) => ({
  label: statisticsPageMessages.flowLabels[flowType],
  value: flowType,
}));

export function StatisticsTemplate({
  elapsedDayCount,
  monthLabel,
  nextMonth,
  previousMonth,
  summary,
  ...flows
}: StatisticsTemplateProps) {
  // 切换月份时页面组件不会重新挂载，收支方向保持用户上次的选择。
  const [flowType, setFlowType] = useState<StatisticsFlowType>("expense");
  const flow = flows[flowType];
  const total = summary[flowType];
  const slices = buildShareSlices(
    flow.categoryRanking,
    statisticsPageMessages.shareOtherLabel,
  );
  const hasRanking =
    flow.categoryRanking.length > 0 || flow.merchantRanking.length > 0;

  return (
    <Stack spacing={2} sx={pageContentSx}>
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

      <SegmentTabs
        ariaLabel={statisticsPageMessages.flowTabsLabel}
        items={flowTabItems}
        onChange={(value) => setFlowType(value as StatisticsFlowType)}
        sx={statisticsSegmentTabsSx}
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
            merchantRanking={flow.merchantRanking}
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

const pageContentSx = {
  ...mainPageGutterInsetSx,
  px: {
    xs: 0,
    sm: designTokens.spacing.page.desktop,
  },
  py: {
    xs: designTokens.spacing.page.mobile,
    sm: designTokens.spacing.page.desktop,
  },
};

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
