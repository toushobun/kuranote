import Typography from "@mui/material/Typography";

import { translate } from "i18n/translate";
import { formatDailyTrendAriaLabel } from "utils/statisticsLabels";
import { AmountBarChart } from "molecules/ui/AmountBarChart/AmountBarChart";
import { SectionCard } from "molecules/ui/SectionCard";
import { statisticsCardTitleSx } from "organisms/statistics/statisticsStyles";
import { designTokens } from "theme/theme";
import { formatAmount } from "utils/accounts";
import { findPeakDayIndex } from "utils/statistics";

type StatisticsDailyChartProps = {
  currency: string;
  /** 当月每天的合计，下标 0 是 1 日。 */
  dailyAmounts: readonly string[];
  /** 已经过去的天数；之后的日子显示为浅灰占位。 */
  elapsedDayCount: number;
  title: string;
};

/** 横轴下方标出日期的日子（再加上月末）。 */
const labeledDays = new Set([1, 5, 10, 15, 20, 25]);

/** 每日收支柱状图：最多的一天加深并标出金额，还没到的日子显示浅灰占位。 */
export function StatisticsDailyChart({
  currency,
  dailyAmounts,
  elapsedDayCount,
  title,
}: StatisticsDailyChartProps) {
  const amounts = dailyAmounts.map(Number);
  const peakIndex = findPeakDayIndex(amounts);

  return (
    <SectionCard sx={{ borderRadius: `${designTokens.radius.xl}px` }}>
      <Typography component="h2" sx={statisticsCardTitleSx}>
        {title}
      </Typography>
      <AmountBarChart
        ariaLabel={formatDailyTrendAriaLabel(
          title,
          peakIndex >= 0
            ? {
                amount: formatAmount(amounts[peakIndex], currency),
                day: peakIndex + 1,
              }
            : null,
        )}
        barGap={2}
        barMaxWidth={8}
        bars={amounts.map((amount, index) => {
          const day = index + 1;
          return {
            amount,
            label:
              labeledDays.has(day) || day === amounts.length
                ? translate("statistics.labels.dayLabel", { day: String(day) })
                : "",
          };
        })}
        currency={currency}
        futureFromIndex={elapsedDayCount}
        height={168}
        highlightIndex={peakIndex}
        highlightTestId="statistics-daily-peak"
      />
    </SectionCard>
  );
}
