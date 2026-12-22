"use client";

import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Image from "next/image";

import {
  formatMonthOverMonthLabel,
  statisticsPageMessages,
} from "config/statisticsMessages";
import { transactionFlowLabels } from "config/transactionMessages";
import { MissingExchangeRateNote } from "molecules/transactions/MissingExchangeRateNote/MissingExchangeRateNote";
import { SectionCard } from "molecules/ui/SectionCard";
import { designTokens } from "theme/theme";
import { transactionFlowColors } from "theme/transactionColors";
import { useUserTheme } from "theme/UserThemeProvider";
import { userThemeTokens } from "theme/userThemeTokens";
import type { StatisticsFlowType } from "types/statistics";
import type { TransactionAmountSummary } from "types/transactions";
import { formatAmount } from "utils/accounts";
import {
  calculateDailyAverage,
  calculateMonthOverMonthPercent,
} from "utils/statistics";

type StatisticsSummaryCardProps = {
  elapsedDayCount: number;
  flowType: StatisticsFlowType;
  previousTotal: string;
  summary: TransactionAmountSummary;
};

const amountColorByKey = {
  balance: "var(--user-theme-stat-value-1)",
  expense: transactionFlowColors.expense.text,
  income: transactionFlowColors.income.text,
} as const;

const oppositeFlow = {
  expense: "income",
  income: "expense",
} as const satisfies Record<StatisticsFlowType, StatisticsFlowType>;

/** 统计页顶部的本月概览：当前方向的合计、比上月、另一方向 / 结余 / 日均。 */
export function StatisticsSummaryCard({
  elapsedDayCount,
  flowType,
  previousTotal,
  summary,
}: StatisticsSummaryCardProps) {
  const { themeKey } = useUserTheme();
  const assetSuffix = userThemeTokens[themeKey].illustration.assetSuffix;
  const total = summary[flowType];
  const changePercent = calculateMonthOverMonthPercent(total, previousTotal);
  const dailyAverage = calculateDailyAverage(total, elapsedDayCount);
  const otherFlow = oppositeFlow[flowType];
  const metrics = [
    {
      amount: summary[otherFlow],
      color: amountColorByKey[otherFlow],
      label: transactionFlowLabels[otherFlow],
    },
    {
      amount: summary.balance,
      color: amountColorByKey.balance,
      label: statisticsPageMessages.balanceLabel,
    },
    {
      amount: dailyAverage === null ? null : String(Math.round(dailyAverage)),
      color: amountColorByKey[flowType],
      label: statisticsPageMessages.dailyAverageLabels[flowType],
    },
  ];

  return (
    <SectionCard sx={cardSx}>
      <Box sx={{ minHeight: mascotSize, pr: `${mascotSize - 24}px` }}>
        <Typography component="h2" sx={totalLabelSx}>
          {statisticsPageMessages.monthTotalLabels[flowType]}
        </Typography>
        <Typography
          component="p"
          sx={{ ...totalAmountSx, color: amountColorByKey[flowType] }}
        >
          {formatAmount(total, summary.currency)}
        </Typography>
        {changePercent !== null ? (
          <Box component="span" sx={changeChipSx}>
            {formatMonthOverMonthLabel(changePercent)}
          </Box>
        ) : null}
      </Box>
      <Box sx={mascotSx}>
        <Image
          fill
          alt={statisticsPageMessages.mascotAlt}
          sizes={`${mascotSize}px`}
          src={`/assets/kura-statistics/statistics_coins_${assetSuffix}.png`}
          style={{ objectFit: "contain", objectPosition: "right bottom" }}
        />
      </Box>

      <Divider sx={{ borderColor: "var(--user-theme-card-border)", my: 2 }} />

      <Stack
        direction="row"
        divider={
          <Divider
            flexItem
            orientation="vertical"
            sx={{ borderColor: "var(--user-theme-card-border)" }}
          />
        }
      >
        {metrics.map((metric) => (
          <Stack key={metric.label} spacing={0.5} sx={metricSx}>
            <Typography sx={metricLabelSx}>{metric.label}</Typography>
            <Typography sx={{ ...metricAmountSx, color: metric.color }}>
              {metric.amount === null
                ? "—"
                : formatAmount(metric.amount, summary.currency)}
            </Typography>
          </Stack>
        ))}
      </Stack>
      <MissingExchangeRateNote
        marginTop={1.5}
        missingRateCount={summary.missingRateCount}
      />
    </SectionCard>
  );
}

const mascotSize = 128;

const cardSx = {
  borderRadius: `${designTokens.radius.xl}px`,
  overflow: "visible",
  position: "relative",
};

const totalLabelSx = {
  color: "var(--user-theme-balance-text)",
  fontSize: 17,
  fontWeight: 900,
};

const totalAmountSx = {
  fontSize: { xs: 34, sm: 40 },
  fontWeight: 900,
  letterSpacing: "-0.01em",
  lineHeight: 1.2,
  mt: 0.5,
  overflowWrap: "anywhere",
};

const changeChipSx = {
  backgroundColor: "var(--user-theme-tx-summary-bg)",
  borderRadius: `${designTokens.radius.full}px`,
  color: "var(--user-theme-balance-text)",
  display: "inline-block",
  fontSize: 13,
  fontWeight: 800,
  mt: 1,
  px: 1.5,
  py: 0.5,
};

const mascotSx = {
  height: mascotSize,
  pointerEvents: "none",
  position: "absolute",
  right: 12,
  top: 12,
  width: mascotSize,
};

const metricSx = {
  alignItems: "center",
  flex: 1,
  minWidth: 0,
  px: 0.5,
};

const metricLabelSx = {
  color: "var(--user-theme-secondary-text)",
  fontSize: 13,
  fontWeight: 700,
};

const metricAmountSx = {
  fontSize: 16,
  fontWeight: 900,
  maxWidth: "100%",
  overflowWrap: "anywhere",
  textAlign: "center",
};
