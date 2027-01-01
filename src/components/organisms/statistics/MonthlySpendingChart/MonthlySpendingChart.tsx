"use client";

import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { spendingDetailMessages } from "config/spendingDetailMessages";
import { AmountBarChart } from "molecules/ui/AmountBarChart/AmountBarChart";
import { SectionCard } from "molecules/ui/SectionCard";
import { statisticsCardTitleSx } from "organisms/statistics/statisticsStyles";
import { designTokens } from "theme/theme";
import type { SpendingSummary } from "types/transactions";
import type { SpendingFlow } from "utils/spendingSummary";

type MonthlySpendingChartProps = {
  flow: SpendingFlow;
  /** 切换年份读取中：柱子换成骨架。 */
  loading?: boolean;
  onChangeYear: (year: number) => void;
  onSelectMonth: (monthIndex: number) => void;
  selectedMonthIndex: number;
  summary: Pick<SpendingSummary, "currency" | "months" | "year" | "years">;
};

/** 商家 / 分类 / 账户每月收支柱状图：‹ 年份 › 切换，点有记录的月份加深并让下方明细跳到那个月。 */
export function MonthlySpendingChart({
  flow,
  loading = false,
  onChangeYear,
  onSelectMonth,
  selectedMonthIndex,
  summary,
}: MonthlySpendingChartProps) {
  const title = spendingDetailMessages.monthlyTitles[flow];
  // years 从新到旧。
  const yearIndex = summary.years.indexOf(summary.year);
  const olderYear = yearIndex >= 0 ? summary.years[yearIndex + 1] : undefined;
  const newerYear = yearIndex > 0 ? summary.years[yearIndex - 1] : undefined;

  return (
    <SectionCard sx={{ borderRadius: `${designTokens.radius.xl}px` }}>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography component="h2" sx={statisticsCardTitleSx}>
          {title}
        </Typography>
        <Stack direction="row" sx={{ alignItems: "center" }}>
          <IconButton
            aria-label={spendingDetailMessages.previousYear}
            disabled={loading || olderYear === undefined}
            onClick={() => olderYear !== undefined && onChangeYear(olderYear)}
            size="small"
          >
            <ChevronLeftRoundedIcon />
          </IconButton>
          <Typography sx={yearSx}>
            {spendingDetailMessages.yearLabel(summary.year)}
          </Typography>
          <IconButton
            aria-label={spendingDetailMessages.nextYear}
            disabled={loading || newerYear === undefined}
            onClick={() => newerYear !== undefined && onChangeYear(newerYear)}
            size="small"
          >
            <ChevronRightRoundedIcon />
          </IconButton>
        </Stack>
      </Stack>
      {loading ? (
        <Skeleton
          aria-hidden
          height={chartHeight + 22}
          sx={{ mt: 4 }}
          variant="rounded"
        />
      ) : (
        <AmountBarChart
          ariaLabel={`${spendingDetailMessages.yearLabel(summary.year)}${title}`}
          barGap={6}
          barMaxWidth={16}
          bars={summary.months.map((month, index) => ({
            amount: Number(month[flow]),
            label: String(index + 1),
            name: spendingDetailMessages.monthLabel(index + 1),
          }))}
          currency={summary.currency}
          height={chartHeight}
          highlightIndex={selectedMonthIndex}
          onSelectBar={(index) => {
            if (summary.months[index]?.transactionCount > 0) {
              onSelectMonth(index);
            }
          }}
        />
      )}
    </SectionCard>
  );
}

const chartHeight = 150;

const yearSx = {
  fontSize: 15,
  fontWeight: 800,
  minWidth: 56,
  textAlign: "center",
};
